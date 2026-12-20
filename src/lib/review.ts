import { Chess } from "chess.js";

import { Classification, PieceColour } from "@core/constants";
import { getNodeChain, getNodeMoveNumber } from "@core/tree";
import { Evaluation, StateTreeNode } from "@core/types";

export interface ReviewPoint {
    id: string;
    moveLabel: string;
    evaluation?: Evaluation;
    /** White's advantage in pawns for the graph, or null without engine data. */
    value: number | null;
    isCheckmate: boolean;
    classification?: Classification;
}

export interface KeyMoment {
    id: string;
    index: number;
    label: string;
    classification: Classification;
    accuracy?: number;
}

export const KEY_MOMENT_CLASSES = new Set<Classification>([
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.INACCURACY,
    Classification.MISTAKE,
    Classification.BLUNDER
]);

/** Convert an engine evaluation to pawns from White's point of view. */
export function evaluationInPawns(evaluation: Evaluation | undefined) {
    if (!evaluation) return null;

    if (evaluation.type === "mate") {
        if (evaluation.value === 0) return 0;
        return evaluation.value > 0 ? 10 : -10;
    }

    return Math.max(-10, Math.min(10, evaluation.value / 100));
}

export function getMoveLabel(node: StateTreeNode, root: StateTreeNode) {
    if (!node.state.move) return "Startstellung";

    const number = Math.floor(getNodeMoveNumber(node, root.state.fen));
    const separator = node.state.moveColour === PieceColour.BLACK ? "…" : ".";
    return `${number}${separator} ${node.state.move.san}`;
}

/** All mainline positions with their evaluation for the review graph. */
export function getReviewPoints(root: StateTreeNode): ReviewPoint[] {
    return getNodeChain(root).map(node => {
        const evaluation = node.state.engineLines[0]?.evaluation;
        const board = new Chess(node.state.fen);
        const isCheckmate = board.isCheckmate();
        // A checkmate position has no real engine line. Flip the value so
        // the graph ends on the winning side instead of at 0.
        const value = isCheckmate
            ? (board.turn() === "w" ? -10 : 10)
            : evaluationInPawns(evaluation);

        return {
            id: node.id,
            moveLabel: getMoveLabel(node, root),
            evaluation,
            value,
            isCheckmate,
            classification: node.state.classification
        };
    });
}

/** Mainline moves that a coach would point out. */
export function getKeyMoments(root: StateTreeNode): KeyMoment[] {
    return getNodeChain(root)
        .map((node, index) => ({ node, index }))
        .filter(({ node }) => (
            Boolean(node.parent)
            && node.state.classification
            && KEY_MOMENT_CLASSES.has(node.state.classification)
        ))
        .map(({ node, index }) => ({
            id: node.id,
            index,
            label: getMoveLabel(node, root),
            classification: node.state.classification!,
            accuracy: node.state.accuracy
        }));
}
