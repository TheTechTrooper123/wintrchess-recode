import { create } from "zustand";

import { findNodeById } from "@core/tree";
import { EngineLine, Evaluation, StateTreeNode } from "@core/types";
import { AnalysisProgress, GameSummary, createRootNode } from "@/lib/analysis";

export interface LoadedGame {
    root: StateTreeNode;
    white: string;
    black: string;
    whiteRating?: number;
    blackRating?: number;
    /** Put Black at the bottom of the board (e.g. when the user played Black). */
    flipped?: boolean;
}

export type StepTarget = "start" | "prev" | "next" | "end";

export type SettingKey =
    | "showEvalBar"
    | "showBestArrow"
    | "showEngineLines"
    | "showMoveFeedback";

export type Settings = Record<SettingKey, boolean>;

interface AppState {
    root: StateTreeNode;
    currentNodeId: string;
    whiteName: string;
    blackName: string;
    whiteRating: number | null;
    blackRating: number | null;
    flipped: boolean;
    depth: number;
    settings: Settings;
    realtimeLines: EngineLine[];
    /** Last evaluation shown, kept during navigation to avoid a reset to 50%. */
    lastEvaluation: Evaluation | null;
    engineThinking: boolean;
    playing: boolean;
    analysing: boolean;
    progress: AnalysisProgress;
    summary: GameSummary | null;
    /** Changes on every loadGame to restart the realtime engine. */
    gameVersion: number;

    loadGame: (game: LoadedGame) => void;
    setCurrentNode: (id: string) => void;
    setFlipped: (flipped: boolean) => void;
    setDepth: (depth: number) => void;
    setSetting: (key: SettingKey, value: boolean) => void;
    step: (target: StepTarget) => void;
    pausePlayback: () => void;
    togglePlayback: () => void;
    advancePlayback: () => void;
}

function mainlineChild(node: StateTreeNode) {
    return node.children.find(child => child.mainline) ?? node.children[0];
}

export const useAppStore = create<AppState>(set => ({
    root: createRootNode(),
    currentNodeId: "0",
    whiteName: "Weiß",
    blackName: "Schwarz",
    whiteRating: null,
    blackRating: null,
    flipped: false,
    depth: 12,
    settings: {
        showEvalBar: true,
        showBestArrow: true,
        showEngineLines: true,
        showMoveFeedback: true
    },
    realtimeLines: [],
    lastEvaluation: null,
    engineThinking: false,
    playing: false,
    analysing: false,
    progress: { done: 0, total: 0 },
    summary: null,
    gameVersion: 0,

    loadGame: game => set(state => ({
        root: game.root,
        currentNodeId: game.root.id,
        whiteName: game.white || "Weiß",
        blackName: game.black || "Schwarz",
        whiteRating: game.whiteRating ?? null,
        blackRating: game.blackRating ?? null,
        flipped: game.flipped ?? false,
        summary: null,
        realtimeLines: [],
        lastEvaluation: null,
        playing: false,
        analysing: false,
        progress: { done: 0, total: 0 },
        // Start the realtime evaluation again, even when the FEN is unchanged.
        gameVersion: state.gameVersion + 1
    })),

    setCurrentNode: id => set({
        currentNodeId: id,
        realtimeLines: [],
        playing: false
    }),

    setFlipped: flipped => set({ flipped }),
    setDepth: depth => set({ depth }),
    setSetting: (key, value) => set(state => ({
        settings: { ...state.settings, [key]: value }
    })),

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
            realtimeLines: [],
            playing: false
        };
    }),

    pausePlayback: () => set(state => (
        state.playing ? { playing: false } : {}
    )),

    togglePlayback: () => set(state => {
        if (state.analysing || !state.root.children.length) return {};

        if (state.playing) return { playing: false };

        const current = findNodeById(state.root, state.currentNodeId);

        // At the end, start again from the beginning.
        if (!mainlineChild(current)) {
            return {
                playing: true,
                currentNodeId: state.root.id,
                realtimeLines: []
            };
        }

        return { playing: true };
    }),

    advancePlayback: () => set(state => {
        if (!state.playing) return {};

        const current = findNodeById(state.root, state.currentNodeId);
        const next = mainlineChild(current);

        if (!next) return { playing: false };

        return {
            currentNodeId: next.id,
            realtimeLines: [],
            playing: Boolean(mainlineChild(next))
        };
    })
}));
