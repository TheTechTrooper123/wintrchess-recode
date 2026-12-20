import { Chess } from "chess.js";

import EngineVersion from "@core/constants/EngineVersion";
import { EngineLine } from "@core/types/game/position/EngineLine";

export const ENGINE_URL = "/engines/stockfish-17-lite-single.js";

const uciEvaluationTypes: Record<string, "centipawn" | "mate" | undefined> = {
    cp: "centipawn",
    mate: "mate"
};

export interface EvaluateOptions {
    depth: number;
    lines?: number;
    onUpdate?: (lines: EngineLine[]) => void;
}

/**
 * Thin wrapper around the Stockfish Web Worker. Jobs run one after another.
 * All returned evaluations are from White's point of view.
 */
export default class Engine {
    private worker: Worker;
    private ready: Promise<void>;
    private queue: Promise<unknown> = Promise.resolve();
    private running = false;
    private destroyed = false;

    constructor(url: string = ENGINE_URL) {
        this.worker = new Worker(url);

        this.ready = new Promise(resolve => {
            const onMessage = (event: MessageEvent) => {
                if (!String(event.data).startsWith("uciok")) return;

                this.worker.removeEventListener("message", onMessage);
                resolve();
            };

            this.worker.addEventListener("message", onMessage);
            this.worker.postMessage("uci");
        });
    }

    evaluate(fen: string, options: EvaluateOptions): Promise<EngineLine[]> {
        const job = this.queue.then(() => this.run(fen, options));
        this.queue = job.catch(() => undefined);

        return job;
    }

    /** Stop the search that is currently running, if there is one. */
    stop() {
        if (this.running) {
            this.worker.postMessage("stop");
        }
    }

    private async run(
        fen: string,
        options: EvaluateOptions
    ): Promise<EngineLine[]> {
        await this.ready;
        if (this.destroyed) return [];

        const multiPv = Math.max(1, options.lines || 1);

        return new Promise(resolve => {
            const found = new Map<number, EngineLine>();

            const finish = () => {
                this.running = false;
                this.worker.removeEventListener("message", onMessage);
                resolve(
                    [...found.values()].sort((a, b) => a.index - b.index)
                );
            };

            const onMessage = (event: MessageEvent) => {
                const message = String(event.data);

                if (message.startsWith("bestmove")) {
                    finish();
                    return;
                }

                if (!message.startsWith("info depth")) return;
                if (message.includes("currmove")) return;
                if (
                    message.includes("upperbound")
                    || message.includes("lowerbound")
                ) return;

                const depthMatch = message.match(/ depth (\d+)/);
                const scoreMatch = message.match(/score (cp|mate) (-?\d+)/);

                if (!depthMatch || !scoreMatch) return;

                const depth = parseInt(depthMatch[1]);
                const index = parseInt(
                    message.match(/ multipv (\d+)/)?.[1] || "1"
                ) || 1;
                if (index > multiPv) return;

                const evaluationType = uciEvaluationTypes[scoreMatch[1]];
                if (!evaluationType) return;

                let value = parseInt(scoreMatch[2]);

                // Engine scores are from the side to move. Make them White's.
                if (new Chess(fen).turn() === "b") value = -value;

                const pv = (message.match(/ pv (.+)$/)?.[1] || "")
                    .trim()
                    .split(/\s+/)
                    .filter(Boolean);

                const moves: { san: string; uci: string }[] = [];
                const pvBoard = new Chess(fen);

                for (const uci of pv) {
                    try {
                        const move = pvBoard.move(uci);
                        moves.push({ san: move.san, uci });
                    } catch {
                        break;
                    }
                }

                if (moves.length === 0) return;

                found.set(index, {
                    evaluation: { type: evaluationType, value },
                    source: EngineVersion.STOCKFISH_17_LITE,
                    depth,
                    index,
                    moves
                });

                options.onUpdate?.(
                    [...found.values()].sort((a, b) => a.index - b.index)
                );
            };

            this.running = true;
            this.worker.addEventListener("message", onMessage);
            this.worker.postMessage(
                `setoption name MultiPV value ${multiPv}`
            );
            this.worker.postMessage(`position fen ${fen}`);
            this.worker.postMessage(`go depth ${options.depth}`);
        });
    }

    destroy() {
        this.destroyed = true;
        this.worker.postMessage("quit");
        this.worker.terminate();
    }
}

let realtimeEngine: Engine | null = null;

export function getRealtimeEngine() {
    return realtimeEngine ??= new Engine();
}

export function createEngine() {
    return new Engine();
}
