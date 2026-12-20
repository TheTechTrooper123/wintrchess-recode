import { cloneDeep } from "lodash-es";

import { getNodeChain } from "@core/types/game/position/StateTreeNode";
import {
    analyseTree,
    summariseGame
} from "@/lib/analysis";
import { useAppStore } from "@/store";

/** Runs the full game analysis: engine evaluations and move classification. */
export function useAnalysis() {
    const analysing = useAppStore(state => state.analysing);
    const progress = useAppStore(state => state.progress);

    async function start() {
        const state = useAppStore.getState();
        if (state.analysing) return;

        const chain = getNodeChain(state.root);

        useAppStore.setState({
            analysing: true,
            summary: null,
            realtimeLines: [],
            progress: { done: 0, total: chain.length }
        });

        try {
            await analyseTree(state.root, {
                depth: state.depth,
                onProgress: progressUpdate => {
                    useAppStore.setState({ progress: progressUpdate });
                }
            });

            const summary = summariseGame(state.root);

            useAppStore.setState({
                root: cloneDeep(state.root),
                summary,
                analysing: false
            });
        } catch (error) {
            console.error(error);
            useAppStore.setState({ analysing: false });
        }
    }

    return { start, analysing, progress };
}
