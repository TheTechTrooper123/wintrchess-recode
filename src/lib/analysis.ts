import { Chess } from "chess.js";

import EngineVersion from "@core/constants/EngineVersion";
import PieceColour from "@core/constants/PieceColour";
import { Classification } from "@core/constants/Classification";
import { STARTING_FEN } from "@core/constants/utils";
import {
    StateTreeNode,
    addChildMove,
    getNodeChain
} from "@core/types/game/position/StateTreeNode";
import { getGameAnalysis } from "@core/lib/reporter/report";
import { getGameAccuracy } from "@core/lib/reporter/accuracy";
import { getOpeningName } from "@core/lib/reporter/utils/opening";

import { createEngine } from "./engine";

export interface AnalysisProgress {
    done: number;
    total: number;
}

export interface PgnParseResult {
    root: StateTreeNode;
    white: string;
    black: string;
    result: string;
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

    const header = (
        chess as unknown as { header?: () => Record<string, string> }
    ).header?.() || {};

    return {
        root,
        white: header.White || "Weiß",
        black: header.Black || "Schwarz",
        result: header.Result || "*"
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
        for (let i = 0; i < chain.length; i++) {
            const node = chain[i];
            const board = new Chess(node.state.fen);
            const hasLegalMoves = board.moves().length > 0;

            let lines = hasLegalMoves
                ? await engine.evaluate(node.state.fen, {
                    depth: options.depth,
                    lines: board.moves().length > 1 ? 2 : 1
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

            options.onProgress?.({ done: i + 1, total: chain.length });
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
    const chain = getNodeChain(root);
    const nodes = chain.filter(node => node.parent);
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
        opening: chain.at(-1)?.state.opening
    };
}
