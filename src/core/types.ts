import { Classification, EngineVersion, PieceColour } from "./constants";

export interface Move {
    san: string;
    uci: string;
}

export interface Evaluation {
    type: "centipawn" | "mate";
    value: number;
}

export interface EngineLine {
    evaluation: Evaluation;
    source: EngineVersion;
    depth: number;
    index: number;
    moves: Move[];
}

export interface BoardState {
    fen: string;
    move?: Move;
    moveColour?: PieceColour;
    engineLines: EngineLine[];
    classification?: Classification;
    accuracy?: number;
    opening?: string;
}

export interface StateTreeNode {
    id: string;
    mainline: boolean;
    state: BoardState;
    children: StateTreeNode[];
    parent?: StateTreeNode;
}
