import { useEffect, useMemo } from "react";

import { findNodeRecursively } from "@core/types/game/position/StateTreeNode";
import { useAppStore } from "@/store";
import { getRealtimeEngine } from "@/lib/engine";

/** Evaluates the position of the current node with the engine. */
export function useRealtimeAnalysis() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const depth = useAppStore(state => state.depth);
    const analysing = useAppStore(state => state.analysing);
    const gameVersion = useAppStore(state => state.gameVersion);

    const fen = useMemo(() => {
        const node = findNodeRecursively(
            root,
            candidate => candidate.id === currentNodeId
        ) ?? root;

        return node.state.fen;
    }, [root, currentNodeId]);

    useEffect(() => {
        if (analysing) return;

        const engine = getRealtimeEngine();
        let cancelled = false;
        let started = false;

        useAppStore.setState({ engineThinking: true });

        const timer = window.setTimeout(() => {
            started = true;

            engine.evaluate(fen, {
                depth: Math.min(depth, 14),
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

            if (started) engine.stop();

            useAppStore.setState({ engineThinking: false });
        };
    }, [fen, depth, analysing, gameVersion]);
}
