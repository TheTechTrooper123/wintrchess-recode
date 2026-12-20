import { Chess } from "chess.js";

import {
    Classification, EngineVersion, PieceColour, STARTING_FEN
} from "@core/constants";
import { addChildMove, getNodeChain } from "@core/tree";
import { EngineLine, StateTreeNode } from "@core/types";
import { getGameAnalysis } from "@core/analysis/report";
import { getGameAccuracy } from "@core/analysis/accuracy";
import { getOpeningName } from "@core/openings";

import { createEngine } from "./engine";

export interface AnalysisProgress {
    done: number;
    total: number;
}

export interface PgnParseResult {
    root: StateTreeNode;
    white: string;
    black: string;
    whiteRating?: number;
    blackRating?: number;
}

export interface GameSummary {
    whiteAccuracy: number;
    blackAccuracy: number;
    counts: {
        white: Partial<Record<Classification, number>>;
        black: Partial<Record<Classification, number>>;
    };
    moveCount: number;
    opening?: string;
}

export function createRootNode(fen: string = STARTING_FEN): StateTreeNode {
    return {
        id: "0",
        mainline: true,
        children: [],
        state: {
            fen,
            engineLines: []
        }
    };
}

function parseElo(value: string | undefined) {
    const rating = Number(value);
    return Number.isInteger(rating) && rating > 0 ? rating : undefined;
}

/** Build a mainline move tree from a PGN string. */
export function parsePgn(pgn: string): PgnParseResult {
    const chess = new Chess();

    try {
        chess.loadPgn(pgn);
    } catch {
        throw new Error("PGN konnte nicht gelesen werden. Prüfe das Format.");
    }

    const history = chess.history({ verbose: true });
    if (history.length === 0) {
        throw new Error("Keine Züge in der Partie gefunden.");
    }

    const root = createRootNode();
    let node = root;
    for (const move of history) {
        node = addChildMove(node, move.san);
    }

    const headers = chess.getHeaders();

    return {
        root,
        white: headers.White || "Weiß",
        black: headers.Black || "Schwarz",
        whiteRating: parseElo(headers.WhiteElo),
        blackRating: parseElo(headers.BlackElo)
    };
}

export function createTreeFromFen(fen: string): StateTreeNode {
    const chess = new Chess(fen);
    return createRootNode(chess.fen());
}

/**
 * Evaluate every position of the mainline and classify all moves.
 * Mutates the nodes of the given tree.
 */
export async function analyseTree(
    root: StateTreeNode,
    options: {
        depth: number;
        onProgress?: (progress: AnalysisProgress) => void;
    }
): Promise<void> {
    const engine = createEngine();
    const chain = getNodeChain(root);

    try {
        for (const [index, node] of chain.entries()) {
            const board = new Chess(node.state.fen);
            const legalMoves = board.moves().length;

            let lines: EngineLine[] = legalMoves > 0
                ? await engine.evaluate(node.state.fen, {
                    depth: options.depth,
                    lines: legalMoves > 1 ? 2 : 1
                })
                : [];

            // Terminal positions have no engine lines. A synthetic line lets
            // the classifier still mark the final move.
            if (lines.length === 0 && node.parent) {
                lines = [{
                    evaluation: { type: "mate", value: 0 },
                    source: EngineVersion.STOCKFISH_17_LITE,
                    depth: 0,
                    index: 1,
                    moves: []
                }];
            }

            if (lines.length > 0) {
                node.state.engineLines = lines;
            }

            node.state.opening = getOpeningName(node.state.fen);

            options.onProgress?.({ done: index + 1, total: chain.length });
        }

        getGameAnalysis(root, {
            includeBrilliant: true,
            includeCritical: true,
            includeTheory: true
        });
    } finally {
        engine.destroy();
    }
}

export function summariseGame(root: StateTreeNode): GameSummary {
    const nodes = getNodeChain(root).filter(node => node.parent);
    const accuracy = getGameAccuracy(root);

    const counts: GameSummary["counts"] = { white: {}, black: {} };

    for (const node of nodes) {
        const classification = node.state.classification;
        if (!classification) continue;

        const bucket = node.state.moveColour === PieceColour.BLACK
            ? counts.black
            : counts.white;

        bucket[classification] = (bucket[classification] ?? 0) + 1;
    }

    return {
        whiteAccuracy: Number.isFinite(accuracy.white) ? accuracy.white : 0,
        blackAccuracy: Number.isFinite(accuracy.black) ? accuracy.black : 0,
        counts,
        moveCount: nodes.length,
        opening: getNodeChain(root).at(-1)?.state.opening
    };
}
