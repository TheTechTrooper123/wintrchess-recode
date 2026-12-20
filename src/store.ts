import { create } from "zustand";
import { Chess, PieceSymbol, Square } from "chess.js";

import {
    StateTreeNode,
    addChildMove,
    findNodeRecursively
} from "@core/types/game/position/StateTreeNode";
import { EngineLine } from "@core/types/game/position/EngineLine";

import {
    AnalysisProgress,
    GameSummary,
    createRootNode
} from "@/lib/analysis";

export interface LoadedGame {
    root: StateTreeNode;
    white: string;
    black: string;
    result: string;
    /** Put Black at the bottom of the board (e.g. when the user played Black). */
    flipped?: boolean;
}

export type StepTarget = "start" | "prev" | "next" | "end";

interface AppState {
    root: StateTreeNode;
    currentNodeId: string;
    whiteName: string;
    blackName: string;
    result: string;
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
    addMove: (
        from: Square,
        to: Square,
        promotion?: PieceSymbol
    ) => boolean;
    setFlipped: (flipped: boolean) => void;
    setDepth: (depth: number) => void;
    setRealtimeLines: (lines: EngineLine[]) => void;
    setEngineThinking: (thinking: boolean) => void;
    step: (target: StepTarget) => void;
}

function getCurrentNode(state: AppState) {
    return findNodeRecursively(
        state.root,
        node => node.id === state.currentNodeId
    ) ?? state.root;
}

export const useAppStore = create<AppState>((set, get) => ({
    root: createRootNode(),
    currentNodeId: "0",
    whiteName: "Weiß",
    blackName: "Schwarz",
    result: "*",
    flipped: false,
    depth: 12,
    realtimeLines: [],
    engineThinking: false,
    analysing: false,
    progress: { done: 0, total: 0 },
    summary: null,
    gameVersion: 0,

    loadGame: game => set(state => ({
        root: game.root,
        currentNodeId: game.root.id,
        whiteName: game.white || "Weiß",
        blackName: game.black || "Schwarz",
        result: game.result || "*",
        flipped: game.flipped ?? false,
        summary: null,
        realtimeLines: [],
        analysing: false,
        progress: { done: 0, total: 0 },
        // Start the realtime evaluation again, even when the FEN is unchanged.
        gameVersion: state.gameVersion + 1
    })),

    newGame: () => set(state => ({
        root: createRootNode(),
        currentNodeId: "0",
        whiteName: "Weiß",
        blackName: "Schwarz",
        result: "*",
        flipped: false,
        summary: null,
        realtimeLines: [],
        analysing: false,
        progress: { done: 0, total: 0 },
        gameVersion: state.gameVersion + 1
    })),

    setCurrentNode: id => set({
        currentNodeId: id,
        realtimeLines: []
    }),

    addMove: (from, to, promotion) => {
        const state = get();
        const node = getCurrentNode(state);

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
    setRealtimeLines: realtimeLines => set({ realtimeLines }),
    setEngineThinking: engineThinking => set({ engineThinking }),

    step: target => {
        const state = get();
        const current = getCurrentNode(state);

        let next = current;

        if (target === "start") {
            next = state.root;
        } else if (target === "prev") {
            next = current.parent ?? current;
        } else if (target === "next") {
            next = current.children.find(child => child.mainline)
                ?? current.children[0]
                ?? current;
        } else if (target === "end") {
            while (next.children.length > 0) {
                next = next.children.find(child => child.mainline)
                    ?? next.children[0];
            }
        }

        set({
            currentNodeId: next.id,
            realtimeLines: []
        });
    }
}));
