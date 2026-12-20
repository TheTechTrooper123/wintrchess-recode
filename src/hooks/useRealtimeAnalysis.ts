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

    const fen = useMemo(
        () => findNodeById(root, currentNodeId).state.fen,
        [root, currentNodeId]
    );

    useEffect(() => {
        if (analysing) return;

        const engine = getRealtimeEngine();
        let cancelled = false;

        useAppStore.setState({ engineThinking: true });

        const timer = window.setTimeout(() => {
            engine.evaluate(fen, {
                depth: Math.min(depth, MAX_REALTIME_DEPTH),
                lines: 1
            }).then(lines => {
                if (cancelled) return;

                useAppStore.setState({
                    realtimeLines: lines,
                    engineThinking: false
                });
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
    }, [fen, depth, analysing, gameVersion]);
}
