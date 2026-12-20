import { Move, PAWN, PieceSymbol, Square } from "chess.js";

import { Evaluation } from "./types";
import { PieceColour, adaptPieceColour } from "./constants";

/**
 * Set the side to move in a FEN and clear the en passant square.
 */
export function setFenTurn(fen: string, colour: PieceColour) {
    const parts = fen.split(" ");
    parts[1] = adaptPieceColour(colour);
    parts[3] = "-";
    return parts.join(" ");
}

export function parseUciMove(uci: string) {
    return {
        from: uci.slice(0, 2) as Square,
        to: uci.slice(2, 4) as Square,
        promotion: uci.charAt(4) || undefined
    };
}

export function isMovePromotion(piece: PieceSymbol, to: Square) {
    const rank = to.at(1);
    return piece === PAWN && (rank === "8" || rank === "1");
}

export function stringifyEvaluation(
    evaluation: Evaluation,
    forceSign = false,
    precision = 2
) {
    if (evaluation.type === "centipawn") {
        const rounded = (evaluation.value / 100).toFixed(precision);
        return forceSign && evaluation.value >= 0 ? `+${rounded}` : rounded;
    }

    if (!forceSign) return `M${Math.abs(evaluation.value)}`;
    if (evaluation.value > 0) return `+M${evaluation.value}`;
    if (evaluation.value < 0) return `-M${Math.abs(evaluation.value)}`;
    return "M0";
}

export function getCaptureSquare(move: Move) {
    return move.isEnPassant()
        ? `${move.to[0]}${move.from[1]}` as Square
        : move.to;
}

export function getSubjectiveEvaluation(
    evaluation: Evaluation,
    colour: PieceColour
): Evaluation {
    return {
        type: evaluation.type,
        value: evaluation.value * (colour === PieceColour.WHITE ? 1 : -1)
    };
}
