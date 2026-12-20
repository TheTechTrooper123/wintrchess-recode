import { Chess } from "chess.js";

import { stringifyEvaluation } from "@core/chess";
import { Evaluation } from "@core/types";

export interface BoardEvaluationDisplay {
    /** White's share of the evaluation bar, between 0 and 1. */
    share: number;
    /** Text next to the eval bar, if there is an evaluation. */
    label?: string;
}

function evaluationShare(evaluation: Evaluation) {
    if (evaluation.type === "mate") {
        if (evaluation.value > 0) return 1;
        if (evaluation.value < 0) return 0;
        return 0.5;
    }

    return 1 / (1 + Math.exp(-0.0035 * evaluation.value));
}

/**
 * Evaluation for the board display. Live engine lines win over the stored
 * analysis and the last shown value. Game-over positions use the board
 * result because terminal positions have no real engine line.
 */
export function getBoardEvaluationDisplay(
    chess: Chess,
    realtimeEvaluation: Evaluation | undefined,
    storedEvaluation: Evaluation | undefined,
    lastEvaluation: Evaluation | null
): BoardEvaluationDisplay {
    if (chess.isCheckmate()) {
        const whiteLost = chess.turn() === "w";
        return {
            share: whiteLost ? 0 : 1,
            label: whiteLost ? "0-1" : "1-0"
        };
    }

    if (chess.isDraw()) {
        return { share: 0.5, label: "½–½" };
    }

    const evaluation = realtimeEvaluation ?? storedEvaluation ?? lastEvaluation;
    if (!evaluation) return { share: 0.5 };

    return {
        share: evaluationShare(evaluation),
        label: stringifyEvaluation(evaluation, true, 1)
    };
}
