import { useEffect, useState } from "react";

import { useAppStore } from "@/store";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useRealtimeAnalysis } from "@/hooks/useRealtimeAnalysis";
import BoardPanel from "@/components/BoardPanel";
import SidePanel from "@/components/SidePanel";
import LoadGameDialog from "@/components/LoadGameDialog";

const depthOptions = [8, 10, 12, 14, 16, 18];

function App() {
    const flipped = useAppStore(state => state.flipped);
    const setFlipped = useAppStore(state => state.setFlipped);
    const depth = useAppStore(state => state.depth);
    const setDepth = useAppStore(state => state.setDepth);
    const step = useAppStore(state => state.step);

    const { start, analysing, progress } = useAnalysis();

    const [dialogOpen, setDialogOpen] = useState(false);

    useRealtimeAnalysis();

    useEffect(() => {
        function onKeyDown(event: KeyboardEvent) {
            const target = event.target as HTMLElement | null;
            if (
                target
                && ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName)
            ) return;

            if (event.key === "ArrowLeft") {
                event.preventDefault();
                step("prev");
            } else if (event.key === "ArrowRight") {
                event.preventDefault();
                step("next");
            } else if (event.key === "Home") {
                event.preventDefault();
                step("start");
            } else if (event.key === "End") {
                event.preventDefault();
                step("end");
            }
        }

        window.addEventListener("keydown", onKeyDown);
        return () => window.removeEventListener("keydown", onKeyDown);
    }, [step]);

    const percent = progress.total > 0
        ? Math.round((progress.done / progress.total) * 100)
        : 0;

    return (
        <div className="app">
            <header className="topbar">
                <div className="brand">
                    <span className="brand-mark">♞</span>
                    <div>
                        <h1>Schach-Analyse</h1>
                        <p>Schachpartien lokal im Browser analysieren</p>
                    </div>
                </div>

                <div className="topbar-actions">
                    <label className="depth-control" title="Suchttiefe der Engine">
                        <span>Tiefe</span>
                        <select
                            value={depth}
                            onChange={event => setDepth(
                                Number(event.target.value)
                            )}
                        >
                            {depthOptions.map(option => (
                                <option key={option} value={option}>
                                    {option}
                                </option>
                            ))}
                        </select>
                    </label>

                    <button
                        className="btn ghost"
                        onClick={() => setFlipped(!flipped)}
                        title="Brett drehen"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M4 8h16l-3-3" />
                            <path d="M20 16H4l3 3" />
                        </svg>
                        Drehen
                    </button>
                    <button
                        className="btn ghost"
                        onClick={() => setDialogOpen(true)}
                    >
                        Partie laden
                    </button>
                    <button
                        className="btn primary"
                        onClick={() => start()}
                        disabled={analysing}
                    >
                        {analysing
                            ? `Analysiere… ${progress.done}/${progress.total}`
                            : "Analysieren"}
                    </button>
                </div>
            </header>

            {analysing && (
                <div className="progress-bar">
                    <div style={{ width: `${percent}%` }} />
                </div>
            )}

            <main className="layout">
                <section className="board-column">
                    <BoardPanel />
                </section>
                <aside className="side-column">
                    <SidePanel />
                </aside>
            </main>

            {dialogOpen && (
                <LoadGameDialog onClose={() => setDialogOpen(false)} />
            )}
        </div>
    );
}

export default App;
