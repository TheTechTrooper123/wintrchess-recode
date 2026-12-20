import {
    BISHOP, BLACK, KING, KNIGHT, PAWN, QUEEN, ROOK, WHITE, Color, PieceSymbol
} from "chess.js";

export const STARTING_FEN =
    "rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1";

export enum Classification {
    BRILLIANT = "brilliant",
    CRITICAL = "critical",
    BEST = "best",
    EXCELLENT = "excellent",
    OKAY = "okay",
    INACCURACY = "inaccuracy",
    MISTAKE = "mistake",
    BLUNDER = "blunder",
    THEORY = "theory",
    FORCED = "forced",
    RISKY = "risky"
}

export const classifValues: Record<Classification, number> = {
    [Classification.BLUNDER]: 0,
    [Classification.MISTAKE]: 1,
    [Classification.INACCURACY]: 2,
    [Classification.RISKY]: 2,
    [Classification.OKAY]: 3,
    [Classification.EXCELLENT]: 4,
    [Classification.BEST]: 5,
    [Classification.CRITICAL]: 5,
    [Classification.BRILLIANT]: 5,
    [Classification.FORCED]: 5,
    [Classification.THEORY]: 5
};

export enum PieceColour {
    WHITE = "white",
    BLACK = "black"
}

export function adaptPieceColour(colour: PieceColour): Color;
export function adaptPieceColour(colour: Color): PieceColour;
export function adaptPieceColour(colour: PieceColour | Color) {
    switch (colour) {
        case WHITE:
            return PieceColour.WHITE;
        case BLACK:
            return PieceColour.BLACK;
        case PieceColour.WHITE:
            return WHITE;
        case PieceColour.BLACK:
            return BLACK;
    }
}

export function flipPieceColour(color: Color): Color;
export function flipPieceColour(color: PieceColour): PieceColour;
export function flipPieceColour(colour: PieceColour | Color) {
    switch (colour) {
        case PieceColour.WHITE:
            return PieceColour.BLACK;
        case PieceColour.BLACK:
            return PieceColour.WHITE;
        case WHITE:
            return BLACK;
        case BLACK:
            return WHITE;
    }
}

export enum EngineVersion {
    STOCKFISH_17_LITE = "stockfish-17-lite-single.js"
}

export const pieceValues: Record<PieceSymbol, number> = {
    [PAWN]: 1,
    [KNIGHT]: 3,
    [BISHOP]: 3,
    [ROOK]: 5,
    [QUEEN]: 9,
    [KING]: Infinity
};
