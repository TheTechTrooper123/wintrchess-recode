import { Chess } from "chess.js";
import { round, uniqueId } from "lodash-es";

import { PieceColour } from "./constants";
import { StateTreeNode } from "./types";

/** Search the tree for the first node that matches the predicate. */
export function findNodeRecursively(
    rootNode: StateTreeNode,
    predicate: (node: StateTreeNode) => boolean
): StateTreeNode | undefined {
    const stack: StateTreeNode[] = [rootNode];

    while (stack.length > 0) {
        const node = stack.pop()!;

        if (predicate(node)) return node;

        stack.push(...node.children);
    }
}

/** Find a node by its id, or fall back to the root node. */
export function findNodeById(rootNode: StateTreeNode, id: string) {
    return findNodeRecursively(rootNode, node => node.id === id) ?? rootNode;
}

/** The root node followed by the mainline moves, in order. */
export function getNodeChain(rootNode: StateTreeNode) {
    const chain: StateTreeNode[] = [];
    const frontier: StateTreeNode[] = [rootNode];

    while (frontier.length > 0) {
        const current = frontier.pop()!;
        chain.push(current);

        const child = current.children[0];
        if (child) frontier.push(child);
    }

    return chain;
}

/**
 * Move number of the given node. Black moves end in 0.5.
 */
export function getNodeMoveNumber(node: StateTreeNode, initialPosition?: string) {
    let initialMoveNumber = 1;

    if (initialPosition) {
        const board = new Chess(initialPosition);
        initialMoveNumber = board.moveNumber()
            + (board.turn() === "b" ? 0.5 : 0);
    }

    let depth = 0;
    let current = node;

    while (current.parent) {
        current = current.parent;
        depth++;
    }

    return round((depth - 1) / 2, 1) + initialMoveNumber;
}

/**
 * Add a child for the SAN move (or return the existing child with that
 * move). Mutates the children of the given node.
 */
export function addChildMove(node: StateTreeNode, san: string) {
    const existing = node.children.find(
        child => child.state.move?.san === san
    );

    if (existing) return existing;

    const move = new Chess(node.state.fen).move(san);

    const child: StateTreeNode = {
        id: uniqueId(),
        mainline: node.mainline && node.children.length === 0,
        parent: node,
        children: [],
        state: {
            fen: move.after,
            engineLines: [],
            move: { san: move.san, uci: move.lan },
            moveColour: move.color === "w"
                ? PieceColour.WHITE
                : PieceColour.BLACK
        }
    };

    node.children.push(child);
    return child;
}
