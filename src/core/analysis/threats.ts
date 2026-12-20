import { Chess, Color, KING, Move as ChessMove, PieceSymbol, Square } from "chess.js";
import { isEqual, minBy, xorWith } from "lodash-es";

import { adaptPieceColour, flipPieceColour } from "../constants";
import { getCaptureSquare, setFenTurn } from "../chess";

export interface BoardPiece {
    square: Square;
    type: PieceSymbol;
    color: Color;
}

export interface RawMove {
    piece: PieceSymbol;
    color: Color;
    from: Square;
    to: Square;
    promotion?: PieceSymbol;
}

interface TransitiveAttacker {
    directFen: string;
    square: Square;
    type: PieceSymbol;
}

function toRawMove(move: ChessMove): RawMove {
    return {
        piece: move.piece,
        color: move.color,
        from: move.from,
        to: move.to,
        promotion: move.promotion
    };
}

export function toBoardPiece(move: RawMove): BoardPiece {
    return {
        square: move.from,
        type: move.piece,
        color: move.color
    };
}

export function getBoardPieces(board: Chess): BoardPiece[] {
    return board.board().flat().filter(
        (piece): piece is BoardPiece => piece !== null
    );
}

function directAttackingMoves(board: Chess, piece: BoardPiece): RawMove[] {
    // Set the turn to the attacker's side (opposite of the piece).
    const attackerBoard = new Chess(
        setFenTurn(
            board.fen(),
            adaptPieceColour(flipPieceColour(piece.color))
        )
    );

    const attackingMoves: RawMove[] = attackerBoard
        .moves({ verbose: true })
        .filter(move => getCaptureSquare(move) === piece.square)
        .map(toRawMove);

    const kingAttackerSquare = attackerBoard
        .attackers(piece.square)
        .find(square => attackerBoard.get(square)?.type === KING);

    if (
        kingAttackerSquare
        && !attackingMoves.some(attack => attack.piece === KING)
    ) {
        attackingMoves.push({
            piece: KING,
            color: flipPieceColour(piece.color),
            from: kingAttackerSquare,
            to: piece.square
        });
    }

    return attackingMoves;
}

/**
 * All moves that attack the piece, directly and through batteries
 * (e.g. a rook behind a bishop).
 */
export function getAttackingMoves(
    board: Chess,
    piece: BoardPiece,
    transitive = true
): RawMove[] {
    const attackingMoves = directAttackingMoves(board, piece);

    if (!transitive) return attackingMoves;

    const frontier: TransitiveAttacker[] = attackingMoves.map(move => ({
        directFen: board.fen(),
        square: move.from,
        type: move.piece
    }));

    while (frontier.length > 0) {
        const attacker = frontier.pop()!;

        // A king cannot stand at the front of a battery.
        if (attacker.type === KING) continue;

        const transitiveBoard = new Chess(attacker.directFen);
        const oldAttackingMoves = directAttackingMoves(transitiveBoard, piece);

        // Remove the piece at the front of the battery and find revealed
        // attackers as the difference between old and new direct attackers.
        transitiveBoard.remove(attacker.square);

        const revealedAttackingMoves = xorWith(
            oldAttackingMoves.filter(move => move.from !== attacker.square),
            directAttackingMoves(transitiveBoard, piece),
            isEqual
        );

        attackingMoves.push(...revealedAttackingMoves);

        frontier.push(...revealedAttackingMoves.map(move => ({
            directFen: transitiveBoard.fen(),
            square: move.from,
            type: move.piece
        })));
    }

    return attackingMoves;
}

export function getDefendingMoves(
    board: Chess,
    piece: BoardPiece,
    transitive = true
): RawMove[] {
    const defenderBoard = new Chess(board.fen());
    const attackingMoves = getAttackingMoves(defenderBoard, piece, false);

    // Simulate taking the piece with each attacker and keep the recapture
    // set with the fewest defenders.
    const recaptureSets = attackingMoves
        .map(attackingMove => {
            const captureBoard = new Chess(
                setFenTurn(
                    defenderBoard.fen(),
                    adaptPieceColour(flipPieceColour(piece.color))
                )
            );

            try {
                captureBoard.move(attackingMove);
            } catch {
                return undefined;
            }

            return getAttackingMoves(
                captureBoard,
                {
                    type: attackingMove.piece,
                    color: attackingMove.color,
                    square: attackingMove.to
                },
                transitive
            );
        })
        .filter((recapturers): recapturers is RawMove[] => Boolean(recapturers));

    const smallestRecapturerSet = minBy(
        recaptureSets,
        recapturers => recapturers.length
    );

    if (smallestRecapturerSet) return smallestRecapturerSet;

    // No attackers: flip the colour of the piece and count its defenders.
    const flippedPiece: BoardPiece = {
        type: piece.type,
        color: flipPieceColour(piece.color),
        square: piece.square
    };

    defenderBoard.put(flippedPiece, piece.square);
    return getAttackingMoves(defenderBoard, flippedPiece, transitive);
}
