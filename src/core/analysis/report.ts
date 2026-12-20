import { adaptPieceColour } from "../constants";
import { getNodeChain } from "../tree";
import { StateTreeNode } from "../types";
import { getOpeningName } from "../openings";
import { getMoveAccuracy } from "./accuracy";
import { classify, ClassificationOptions } from "./classify";
import {
    extractCurrentStateTreeNode, extractPreviousStateTreeNode
} from "./extract";

/**
 * Classify all moves of the tree, calculate the accuracy per move and set
 * the opening names. Mutates the nodes in place.
 */
export function getGameAnalysis(
    rootNode: StateTreeNode,
    options?: ClassificationOptions
) {
    for (const node of getNodeChain(rootNode)) {
        try {
            node.state.classification = classify(node, options);
        } catch {
            node.state.classification = undefined;
        }

        node.state.opening = getOpeningName(node.state.fen);

        if (!node.parent) continue;

        const previous = extractPreviousStateTreeNode(node.parent);
        const current = extractCurrentStateTreeNode(node);

        if (!previous || !current) continue;

        node.state.accuracy = getMoveAccuracy(
            previous.evaluation,
            current.evaluation,
            adaptPieceColour(current.playedMove.color)
        );
    }
}
