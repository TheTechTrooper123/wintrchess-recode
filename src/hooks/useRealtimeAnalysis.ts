import { useEffect, useMemo } from "react";

import { findNodeById } from "@core/tree";
import { MAX_REALTIME_DEPTH, getRealtimeEngine } from "@/lib/engine";
import { useAppStore } from "@/store";

/** Evaluates the position of the current node with the engine. */
export function useRealtimeAnalysis() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const depth = useAppStore(state => state.depth);
    const analysing = useAppStore(state => state.analysing);
    const gameVersion = useAppStore(state => state.gameVersion);
    const showEngineLines = useAppStore(state => state.settings.showEngineLines);
    const showEvalBar = useAppStore(state => state.settings.showEvalBar);
    const showBestArrow = useAppStore(state => state.settings.showBestArrow);
    const needsEngine = showEngineLines || showEvalBar || showBestArrow;

    const fen = useMemo(
        () => findNodeById(root, currentNodeId).state.fen,
        [root, currentNodeId]
    );

    useEffect(() => {
        if (analysing || !needsEngine) {
            if (!needsEngine) {
                const state = useAppStore.getState();
                if (state.realtimeLines.length > 0 || state.engineThinking) {
                    useAppStore.setState({
                        realtimeLines: [],
                        engineThinking: false
                    });
                }
            }
            return;
        }

        const engine = getRealtimeEngine();
        let cancelled = false;

        useAppStore.setState({ engineThinking: true });

        const timer = window.setTimeout(() => {
            engine.evaluate(fen, {
                depth: Math.min(depth, MAX_REALTIME_DEPTH),
                lines: showEngineLines ? 2 : 1
            }).then(lines => {
                if (cancelled) return;

                useAppStore.setState(state => ({
                    realtimeLines: lines,
                    engineThinking: false,
                    lastEvaluation: lines[0]?.evaluation
                        ?? state.lastEvaluation
                }));
            }).catch(() => {
                if (!cancelled) {
                    useAppStore.setState({ engineThinking: false });
                }
            });
        }, 120);

        return () => {
            cancelled = true;
            window.clearTimeout(timer);
            engine.stop();
            useAppStore.setState({ engineThinking: false });
        };
    }, [fen, depth, analysing, gameVersion, needsEngine, showEngineLines]);
}
