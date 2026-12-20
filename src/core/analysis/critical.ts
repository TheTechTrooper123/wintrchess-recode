import { QUEEN } from "chess.js";

import { adaptPieceColour, flipPieceColour } from "../constants";
import { getCaptureSquare } from "../chess";
import { getExpectedPointsLoss } from "./accuracy";
import {
    ExtractedCurrentNode, ExtractedPreviousNode
} from "./extract";
import { isPieceSafe } from "./safety";

/**
 * Whether a move can be critical at all. Easy or forced moves cannot be
 * critical. Also a preliminary check for brilliant moves.
 */
export function isMoveCriticalCandidate(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    // Still completely winning even without this move.
    const secondEvaluation = previous.secondSubjectiveEvaluation;

    if (secondEvaluation) {
        if (secondEvaluation.type === "centipawn" && secondEvaluation.value >= 700) {
            return false;
        }
    } else if (
        current.evaluation.type === "centipawn"
        && current.subjectiveEvaluation.value >= 700
    ) {
        return false;
    }

    if (current.subjectiveEvaluation.value < 0) return false;
    if (current.playedMove.promotion === QUEEN) return false;
    if (previous.board.isCheck()) return false;

    return true;
}

export function considerCriticalClassification(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    if (!isMoveCriticalCandidate(previous, current)) return false;

    // Finding a mate is not critical.
    if (
        current.subjectiveEvaluation.type === "mate"
        && current.subjectiveEvaluation.value > 0
    ) return false;

    // A critical move cannot capture free material.
    if (current.playedMove.captured) {
        const capturedPieceSafe = isPieceSafe(previous.board, {
            color: flipPieceColour(current.playedMove.color),
            square: getCaptureSquare(current.playedMove),
            type: current.playedMove.captured
        });

        if (!capturedPieceSafe) return false;
    }

    if (!previous.secondTopLine?.evaluation) return false;

    const secondTopMovePointLoss = getExpectedPointsLoss(
        previous.evaluation,
        previous.secondTopLine.evaluation,
        adaptPieceColour(current.playedMove.color)
    );

    // 10% loss is the middle between inaccuracy and mistake.
    return secondTopMovePointLoss >= 0.1;
}
