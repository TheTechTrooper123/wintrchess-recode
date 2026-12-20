import { Classification, classifValues } from "../constants";
import { StateTreeNode } from "../types";
import { getOpeningName } from "../openings";
import { considerBrilliantClassification } from "./brilliant";
import { considerCriticalClassification } from "./critical";
import { pointLossClassify } from "./pointLoss";
import {
    extractCurrentStateTreeNode, extractPreviousStateTreeNode,
    ExtractedCurrentNode, ExtractedPreviousNode
} from "./extract";

export interface ClassificationOptions {
    includeBrilliant?: boolean;
    includeCritical?: boolean;
    includeTheory?: boolean;
}

function classifyMove(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode,
    options: Required<ClassificationOptions>
) {
    if (previous.board.moves().length <= 1) return Classification.FORCED;

    if (current.board.isCheckmate()) return Classification.BEST;

    if (options.includeTheory && getOpeningName(current.state.fen)) {
        return Classification.THEORY;
    }

    const topMovePlayed = previous.topMove.san === current.playedMove.san;

    let classification = topMovePlayed
        ? Classification.BEST
        : pointLossClassify(previous, current);

    if (
        options.includeCritical
        && topMovePlayed
        && considerCriticalClassification(previous, current)
    ) classification = Classification.CRITICAL;

    if (
        options.includeBrilliant
        && classifValues[classification] >= classifValues[Classification.BEST]
        && considerBrilliantClassification(previous, current)
    ) classification = Classification.BRILLIANT;

    return classification;
}

export function classify(node: StateTreeNode, options?: ClassificationOptions) {
    if (!node.parent) {
        throw new Error("no parent node exists to compare with.");
    }

    const previous = extractPreviousStateTreeNode(node.parent);
    const current = extractCurrentStateTreeNode(node);

    if (!previous || !current) {
        throw new Error("information missing from current or previous node.");
    }

    const opts: Required<ClassificationOptions> = {
        includeBrilliant: true,
        includeCritical: true,
        includeTheory: true,
        ...options
    };

    return classifyMove(previous, current, opts);
}
