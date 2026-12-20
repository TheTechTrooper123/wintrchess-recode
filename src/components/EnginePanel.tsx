import { stringifyEvaluation } from "@core/chess";
import { MAX_REALTIME_DEPTH } from "@/lib/engine";
import { useAppStore } from "@/store";

function EnginePanel() {
    const lines = useAppStore(state => state.realtimeLines);
    const thinking = useAppStore(state => state.engineThinking);
    const depth = useAppStore(state => state.depth);
    const displayDepth = Math.min(depth, MAX_REALTIME_DEPTH);

    return (
        <div className="engine-panel">
            <div className="engine-head">
                <span className="panel-title">Engine</span>
                <span className="engine-meta">
                    Stockfish 17 Lite · Tiefe {displayDepth}
                    {thinking && <span className="spinner" />}
                </span>
            </div>

            {lines.length === 0 ? (
                <p className="hint">
                    {thinking ? "Denke nach…" : "Noch keine Bewertung."}
                </p>
            ) : (
                lines.slice(0, 2).map((line, index) => (
                    <div className="engine-line" key={index}>
                        <span
                            className={`engine-eval ${
                                line.evaluation.value >= 0
                                    ? "white-advantage"
                                    : "black-advantage"
                            }`}
                        >
                            {stringifyEvaluation(line.evaluation, true, 2)}
                        </span>
                        <span className="engine-moves">
                            {line.moves.slice(0, 8)
                                .map(move => move.san)
                                .join(" ")}
                        </span>
                    </div>
                ))
            )}
        </div>
    );
}

export default EnginePanel;
