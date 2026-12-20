import { WHITE } from "chess.js";

import { Classification, adaptPieceColour } from "../constants";
import { getExpectedPointsLoss } from "./accuracy";
import {
    ExtractedCurrentNode, ExtractedPreviousNode
} from "./extract";

function mateToMateClassify(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    const previousSubjectiveValue = previous.evaluation.value * (
        current.playedMove.color === WHITE ? 1 : -1
    );
    const subjectiveValue = current.subjectiveEvaluation.value;

    // Winning mate to losing mate.
    if (previousSubjectiveValue > 0 && subjectiveValue < 0) {
        return subjectiveValue < -3
            ? Classification.MISTAKE
            : Classification.BLUNDER;
    }

    // For the losing side, keeping the mate the same is best. Only the
    // winning side expects a mate loss of -1.
    const mateLoss = (
        (current.evaluation.value - previous.evaluation.value)
        * (current.playedMove.color === WHITE ? 1 : -1)
    );

    if (mateLoss < 0 || (mateLoss === 0 && subjectiveValue < 0)) {
        return Classification.BEST;
    }
    if (mateLoss < 2) return Classification.EXCELLENT;
    if (mateLoss < 7) return Classification.OKAY;
    return Classification.INACCURACY;
}

function mateToCentipawnClassify(subjectiveValue: number) {
    if (subjectiveValue >= 800) return Classification.EXCELLENT;
    if (subjectiveValue >= 400) return Classification.OKAY;
    if (subjectiveValue >= 200) return Classification.INACCURACY;
    if (subjectiveValue >= 0) return Classification.MISTAKE;
    return Classification.BLUNDER;
}

function centipawnToMateClassify(subjectiveValue: number) {
    if (subjectiveValue > 0) return Classification.BEST;
    if (subjectiveValue >= -2) return Classification.BLUNDER;
    if (subjectiveValue >= -5) return Classification.MISTAKE;
    return Classification.INACCURACY;
}

function centipawnToCentipawnClassify(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    const pointLoss = getExpectedPointsLoss(
        previous.evaluation,
        current.evaluation,
        adaptPieceColour(current.playedMove.color)
    );

    if (pointLoss < 0.01) return Classification.BEST;
    if (pointLoss < 0.045) return Classification.EXCELLENT;
    if (pointLoss < 0.08) return Classification.OKAY;
    if (pointLoss < 0.12) return Classification.INACCURACY;
    if (pointLoss < 0.22) return Classification.MISTAKE;
    return Classification.BLUNDER;
}

/** Classify a move by its expected point loss or mate loss. */
export function pointLossClassify(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    const previousType = previous.evaluation.type;
    const currentType = current.evaluation.type;

    if (previousType === "mate" && currentType === "mate") {
        return mateToMateClassify(previous, current);
    }

    if (previousType === "mate" && currentType === "centipawn") {
        return mateToCentipawnClassify(current.subjectiveEvaluation.value);
    }

    if (previousType === "centipawn" && currentType === "mate") {
        return centipawnToMateClassify(current.subjectiveEvaluation.value);
    }

    return centipawnToCentipawnClassify(previous, current);
}
