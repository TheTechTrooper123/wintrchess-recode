import { Chess, Move as ChessMove, WHITE } from "chess.js";
import { maxBy } from "lodash-es";

import { adaptPieceColour } from "../constants";
import { BoardState, EngineLine, Evaluation, StateTreeNode } from "../types";
import { getSubjectiveEvaluation } from "../chess";

export interface ExtractedNode {
    board: Chess;
    state: BoardState;
    topLine: EngineLine;
    evaluation: Evaluation;
    secondTopLine?: EngineLine;
    secondTopMove?: ChessMove;
    secondSubjectiveEvaluation?: Evaluation;
}

export interface ExtractedPreviousNode extends ExtractedNode {
    topMove: ChessMove;
    subjectiveEvaluation?: Evaluation;
    playedMove?: ChessMove;
}

export interface ExtractedCurrentNode extends ExtractedNode {
    topMove?: ChessMove;
    subjectiveEvaluation: Evaluation;
    playedMove: ChessMove;
}

type PieceMovement = { from: ChessMove["from"]; to: ChessMove["to"]; promotion?: ChessMove["promotion"] };

function safeMove(fen: string, move: string | PieceMovement) {
    try {
        return new Chess(fen).move(move);
    } catch {
        return undefined;
    }
}

/** Line with the highest depth and lowest index. */
function getTopEngineLine(lines: EngineLine[]) {
    return maxBy(lines, line => line.depth - line.index);
}

/** Line from the same search group as the reference line, at another index. */
function getLineGroupSibling(
    lines: EngineLine[],
    referenceLine: EngineLine,
    index: number
) {
    return lines.find(line => (
        line.depth === referenceLine.depth
        && line.source === referenceLine.source
        && line.index === index
    ));
}

function extractSecondTopMove(node: StateTreeNode, topLine: EngineLine) {
    const secondTopLine = getLineGroupSibling(
        node.state.engineLines,
        topLine,
        2
    );

    const secondTopMoveSan = secondTopLine?.moves[0]?.san;
    const secondTopMove = secondTopMoveSan
        ? safeMove(node.state.fen, secondTopMoveSan)
        : undefined;

    const secondSubjectiveEvaluation = secondTopLine?.evaluation
        && secondTopMove
        ? getSubjectiveEvaluation(
            secondTopLine.evaluation,
            adaptPieceColour(secondTopMove.color)
        )
        : undefined;

    return {
        secondTopLine,
        secondTopMove,
        secondSubjectiveEvaluation
    };
}

export function extractPreviousStateTreeNode(
    node: StateTreeNode
): ExtractedPreviousNode | null {
    const topLine = getTopEngineLine(node.state.engineLines);
    if (!topLine) return null;

    const topMoveSan = topLine.moves.at(0)?.san;
    if (!topMoveSan) return null;

    const topMove = safeMove(node.state.fen, topMoveSan);
    if (!topMove) return null;

    const playedMove = node.parent
        && node.state.move
        && safeMove(node.parent.state.fen, node.state.move.san);

    const subjectiveEvaluation = getSubjectiveEvaluation(
        topLine.evaluation,
        adaptPieceColour(playedMove?.color || WHITE)
    );

    return {
        board: new Chess(node.state.fen),
        state: node.state,
        topLine,
        topMove,
        ...extractSecondTopMove(node, topLine),
        evaluation: topLine.evaluation,
        subjectiveEvaluation,
        playedMove
    };
}

export function extractCurrentStateTreeNode(
    node: StateTreeNode
): ExtractedCurrentNode | null {
    if (!node.parent) return null;

    const topLine = getTopEngineLine(node.state.engineLines);
    if (!topLine) return null;

    const topMoveSan = topLine.moves.at(0)?.san;
    const topMove = topMoveSan
        ? safeMove(node.state.fen, topMoveSan)
        : undefined;

    const playedMoveSan = node.state.move?.san;
    if (!playedMoveSan) return null;

    const playedMove = safeMove(node.parent.state.fen, playedMoveSan);
    if (!playedMove) return null;

    const subjectiveEvaluation = getSubjectiveEvaluation(
        topLine.evaluation,
        adaptPieceColour(playedMove.color || WHITE)
    );

    return {
        board: new Chess(node.state.fen),
        state: node.state,
        topLine,
        topMove,
        ...extractSecondTopMove(node, topLine),
        evaluation: topLine.evaluation,
        subjectiveEvaluation,
        playedMove
    };
}
