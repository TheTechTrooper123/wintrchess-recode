import { Chess, KING, KNIGHT, Move as ChessMove, PAWN, QUEEN, ROOK } from "chess.js";
import { differenceWith, isEqual, minBy } from "lodash-es";

import { PieceColour, adaptPieceColour, pieceValues } from "../constants";
import { setFenTurn } from "../chess";
import {
    BoardPiece, RawMove, getAttackingMoves, getBoardPieces, getDefendingMoves,
    toBoardPiece
} from "./threats";

export function isPieceSafe(
    board: Chess,
    piece: BoardPiece,
    playedMove?: ChessMove
) {
    const directAttackers = getAttackingMoves(board, piece, false)
        .map(toBoardPiece);
    const attackers = getAttackingMoves(board, piece).map(toBoardPiece);
    const defenders = getDefendingMoves(board, piece).map(toBoardPiece);

    // Favourable sacrifices (rook for two pieces etc.) are safe.
    if (
        playedMove?.captured
        && piece.type === ROOK
        && pieceValues[playedMove.captured] === pieceValues[KNIGHT]
        && attackers.length === 1
        && defenders.length > 0
        && pieceValues[attackers[0].type] === pieceValues[KNIGHT]
    ) return true;

    // A direct attacker of lower value makes the piece unsafe.
    if (directAttackers.some(
        attacker => pieceValues[attacker.type] < pieceValues[piece.type]
    )) return false;

    // More defenders than attackers means the piece is safe.
    if (attackers.length <= defenders.length) return true;

    const lowestValueAttacker = minBy(
        directAttackers,
        attacker => pieceValues[attacker.type]
    );

    if (!lowestValueAttacker) return true;

    // A piece lower in value than any direct attacker, defended by a piece
    // lower in value than all direct attackers, is safe.
    if (
        pieceValues[piece.type] < pieceValues[lowestValueAttacker.type]
        && defenders.some(
            defender => pieceValues[defender.type] < pieceValues[lowestValueAttacker.type]
        )
    ) return true;

    // A piece defended by any pawn is safe.
    return defenders.some(defender => defender.type === PAWN);
}

export function getUnsafePieces(
    board: Chess,
    colour: PieceColour,
    playedMove?: ChessMove
) {
    const capturedPieceValue = playedMove?.captured
        ? pieceValues[playedMove.captured]
        : 0;

    return getBoardPieces(board).filter(piece => (
        piece.color === adaptPieceColour(colour)
        && piece.type !== PAWN
        && piece.type !== KING
        && pieceValues[piece.type] > capturedPieceValue
        && !isPieceSafe(board, piece, playedMove)
    ));
}

/**
 * Attacking moves of unsafe pieces of the given colour that are at least
 * as valuable as the threatened piece.
 */
function relativeUnsafePieceAttacks(
    actionBoard: Chess,
    threatenedPiece: BoardPiece,
    colour: PieceColour,
    playedMove?: ChessMove
) {
    return getUnsafePieces(actionBoard, colour, playedMove)
        .filter(unsafePiece => (
            unsafePiece.square !== threatenedPiece.square
            && pieceValues[unsafePiece.type] >= pieceValues[threatenedPiece.type]
        ))
        .flatMap(unsafePiece => getAttackingMoves(actionBoard, unsafePiece, false));
}

function isLowValueMateSacrifice(board: Chess, threatenedPiece: BoardPiece) {
    return pieceValues[threatenedPiece.type] < pieceValues[QUEEN]
        && board.moves().some(move => move.includes("#"));
}

/**
 * Whether the move creates a counterthreat greater than the threat on the
 * threatened piece.
 */
function moveCreatesGreaterThreat(
    board: Chess,
    threatenedPiece: BoardPiece,
    actingMove: RawMove
) {
    const actionBoard = new Chess(board.fen());
    const colour = adaptPieceColour(actingMove.color);

    const previousRelativeAttacks = relativeUnsafePieceAttacks(
        actionBoard,
        threatenedPiece,
        colour
    );

    let bakedMove: ChessMove;

    try {
        bakedMove = actionBoard.move(actingMove);
    } catch {
        return false;
    }

    const relativeAttacks = relativeUnsafePieceAttacks(
        actionBoard,
        threatenedPiece,
        colour,
        bakedMove
    );

    if (differenceWith(relativeAttacks, previousRelativeAttacks, isEqual).length > 0) {
        return true;
    }

    return isLowValueMateSacrifice(actionBoard, threatenedPiece);
}

/** Whether any greater threat exists after the move. */
function moveLeavesGreaterThreat(
    board: Chess,
    threatenedPiece: BoardPiece,
    actingMove: RawMove
) {
    const actionBoard = new Chess(board.fen());

    try {
        actionBoard.move(actingMove);
    } catch {
        return false;
    }

    const relativeAttacks = relativeUnsafePieceAttacks(
        actionBoard,
        threatenedPiece,
        adaptPieceColour(actingMove.color)
    );

    return relativeAttacks.length > 0
        || isLowValueMateSacrifice(actionBoard, threatenedPiece);
}

/** Whether every acting move leaves a greater threat behind. */
export function hasDangerLevels(
    board: Chess,
    threatenedPiece: BoardPiece,
    actingMoves: RawMove[]
) {
    return actingMoves.every(actingMove => moveLeavesGreaterThreat(
        board,
        threatenedPiece,
        actingMove
    ));
}

/** Whether a piece is unsafe on its square and on every square it can reach. */
export function isPieceTrapped(board: Chess, piece: BoardPiece) {
    const calibratedBoard = new Chess(
        setFenTurn(board.fen(), adaptPieceColour(piece.color))
    );

    const standingSafety = isPieceSafe(calibratedBoard, piece);
    const pieceMoves = calibratedBoard.moves({
        square: piece.square,
        verbose: true
    });

    const allMovesUnsafe = pieceMoves.every(move => {
        if (move.captured === KING) return false;

        const escapeBoard = new Chess(calibratedBoard.fen());

        if (moveCreatesGreaterThreat(escapeBoard, piece, move)) return true;

        const escapeMove = escapeBoard.move(move);

        return !isPieceSafe(
            escapeBoard,
            { ...piece, square: escapeMove.to },
            escapeMove
        );
    });

    return !standingSafety && allMovesUnsafe;
}
