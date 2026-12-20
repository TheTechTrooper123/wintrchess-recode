import { adaptPieceColour } from "../constants";
import {
    ExtractedCurrentNode, ExtractedPreviousNode
} from "./extract";
import { isMoveCriticalCandidate } from "./critical";
import { isPieceTrapped, hasDangerLevels, getUnsafePieces } from "./safety";
import { getAttackingMoves } from "./threats";

export function considerBrilliantClassification(
    previous: ExtractedPreviousNode,
    current: ExtractedCurrentNode
) {
    if (!isMoveCriticalCandidate(previous, current)) return false;
    if (current.playedMove.promotion) return false;

    const colour = adaptPieceColour(current.playedMove.color);

    const previousUnsafePieces = getUnsafePieces(previous.board, colour);
    const unsafePieces = getUnsafePieces(
        current.board,
        colour,
        current.playedMove
    );

    // Moving a piece to safety disallows a brilliant move.
    if (
        !current.board.isCheck()
        && unsafePieces.length < previousUnsafePieces.length
    ) return false;

    // Equal or greater counterthreats for every unsafe piece disallow it.
    const dangerLevelsProtected = unsafePieces.every(unsafePiece => (
        hasDangerLevels(
            current.board,
            unsafePiece,
            getAttackingMoves(current.board, unsafePiece, false)
        )
    ));

    if (dangerLevelsProtected) return false;

    const previousTrappedPieces = previousUnsafePieces.filter(
        unsafePiece => isPieceTrapped(previous.board, unsafePiece)
    );
    const trappedPieces = unsafePieces.filter(
        unsafePiece => isPieceTrapped(current.board, unsafePiece)
    );

    const movedPieceWasTrapped = previousTrappedPieces.some(
        trappedPiece => trappedPiece.square === current.playedMove.from
    );

    if (
        trappedPieces.length === unsafePieces.length
        || movedPieceWasTrapped
        || trappedPieces.length < previousTrappedPieces.length
    ) return false;

    return unsafePieces.length > 0;
}
