import { create } from "zustand";
import { Chess, PieceSymbol, Square } from "chess.js";

import { addChildMove, findNodeById } from "@core/tree";
import { EngineLine, StateTreeNode } from "@core/types";
import { AnalysisProgress, GameSummary, createRootNode } from "@/lib/analysis";

export interface LoadedGame {
    root: StateTreeNode;
    white: string;
    black: string;
    /** Put Black at the bottom of the board (e.g. when the user played Black). */
    flipped?: boolean;
}

export type StepTarget = "start" | "prev" | "next" | "end";

interface AppState {
    root: StateTreeNode;
    currentNodeId: string;
    whiteName: string;
    blackName: string;
    flipped: boolean;
    depth: number;
    realtimeLines: EngineLine[];
    engineThinking: boolean;
    analysing: boolean;
    progress: AnalysisProgress;
    summary: GameSummary | null;
    /** Changes on every loadGame/newGame to restart the realtime engine. */
    gameVersion: number;

    loadGame: (game: LoadedGame) => void;
    newGame: () => void;
    setCurrentNode: (id: string) => void;
    addMove: (from: Square, to: Square, promotion?: PieceSymbol) => boolean;
    setFlipped: (flipped: boolean) => void;
    setDepth: (depth: number) => void;
    step: (target: StepTarget) => void;
}

function mainlineChild(node: StateTreeNode) {
    return node.children.find(child => child.mainline) ?? node.children[0];
}

/** Fields that reset on every loadGame/newGame and restart the engine. */
function resetSession(state: AppState) {
    return {
        whiteName: "Weiß",
        blackName: "Schwarz",
        flipped: false,
        summary: null,
        realtimeLines: [],
        analysing: false,
        progress: { done: 0, total: 0 },
        gameVersion: state.gameVersion + 1
    };
}

export const useAppStore = create<AppState>((set, get) => ({
    root: createRootNode(),
    currentNodeId: "0",
    whiteName: "Weiß",
    blackName: "Schwarz",
    flipped: false,
    depth: 12,
    realtimeLines: [],
    engineThinking: false,
    analysing: false,
    progress: { done: 0, total: 0 },
    summary: null,
    gameVersion: 0,

    loadGame: game => set(state => ({
        ...resetSession(state),
        root: game.root,
        currentNodeId: game.root.id,
        whiteName: game.white || "Weiß",
        blackName: game.black || "Schwarz",
        flipped: game.flipped ?? false
    })),

    newGame: () => set(state => ({
        ...resetSession(state),
        root: createRootNode(),
        currentNodeId: "0"
    })),

    setCurrentNode: id => set({
        currentNodeId: id,
        realtimeLines: []
    }),

    addMove: (from, to, promotion) => {
        const state = get();
        const node = findNodeById(state.root, state.currentNodeId);

        try {
            const move = new Chess(node.state.fen).move({
                from,
                to,
                promotion
            });

            const child = addChildMove(node, move.san);

            set({
                root: { ...state.root },
                currentNodeId: child.id,
                realtimeLines: []
            });

            return true;
        } catch {
            return false;
        }
    },

    setFlipped: flipped => set({ flipped }),
    setDepth: depth => set({ depth }),

    step: target => set(state => {
        const current = findNodeById(state.root, state.currentNodeId);
        let next = current;

        if (target === "start") {
            next = state.root;
        } else if (target === "prev") {
            next = current.parent ?? current;
        } else if (target === "next") {
            next = mainlineChild(current) ?? current;
        } else {
            let child: StateTreeNode | undefined;
            while ((child = mainlineChild(next))) {
                next = child;
            }
        }

        return {
            currentNodeId: next.id,
            realtimeLines: []
        };
    })
}));
