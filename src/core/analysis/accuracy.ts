import { meanBy } from "lodash-es";

import { PieceColour, flipPieceColour } from "../constants";
import { Evaluation, StateTreeNode } from "../types";
import { getNodeChain } from "../tree";

const CENTIPAWN_GRADIENT = 0.0035;

function expectedPoints(evaluation: Evaluation, moveColour: PieceColour) {
    if (evaluation.type === "mate") {
        if (evaluation.value === 0) {
            return Number(moveColour === PieceColour.WHITE);
        }
        return Number(evaluation.value > 0);
    }

    return 1 / (1 + Math.exp(-CENTIPAWN_GRADIENT * evaluation.value));
}

export function getExpectedPointsLoss(
    previousEvaluation: Evaluation,
    currentEvaluation: Evaluation,
    moveColour: PieceColour
) {
    return Math.max(
        0,
        (
            expectedPoints(previousEvaluation, flipPieceColour(moveColour))
            - expectedPoints(currentEvaluation, moveColour)
        ) * (moveColour === PieceColour.WHITE ? 1 : -1)
    );
}

export function getMoveAccuracy(
    previousEvaluation: Evaluation,
    currentEvaluation: Evaluation,
    moveColour: PieceColour
) {
    const pointLoss = getExpectedPointsLoss(
        previousEvaluation,
        currentEvaluation,
        moveColour
    );

    return 103.16 * Math.exp(-4 * pointLoss) - 3.17;
}

export function getGameAccuracy(rootNode: StateTreeNode) {
    const scoredNodes = getNodeChain(rootNode).filter(
        node => node.state.accuracy !== undefined
    );

    const average = (colour: PieceColour) => meanBy(
        scoredNodes.filter(node => node.state.moveColour === colour),
        node => node.state.accuracy!
    );

    return {
        white: average(PieceColour.WHITE),
        black: average(PieceColour.BLACK)
    };
}
