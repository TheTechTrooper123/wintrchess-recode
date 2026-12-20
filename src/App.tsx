import { useEffect, useRef, useState } from "react";

import { useAppStore } from "@/store";
import type { SettingKey } from "@/store";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useRealtimeAnalysis } from "@/hooks/useRealtimeAnalysis";
import BoardPanel from "@/components/BoardPanel";
import SidePanel from "@/components/SidePanel";
import LoadGameDialog from "@/components/LoadGameDialog";

const depthOptions = [8, 10, 12, 14, 16, 18];

const SETTING_OPTIONS: { key: SettingKey; label: string }[] = [
    { key: "showEvalBar", label: "Bewertungsbalken" },
    { key: "showBestArrow", label: "Bester-Zug-Pfeil" },
    { key: "showEngineLines", label: "Engine-Zeilen" },
    { key: "showMoveFeedback", label: "Coach-Feedback" }
];

function App() {
    const flipped = useAppStore(state => state.flipped);
    const setFlipped = useAppStore(state => state.setFlipped);
    const depth = useAppStore(state => state.depth);
    const setDepth = useAppStore(state => state.setDepth);
    const settings = useAppStore(state => state.settings);
    const setSetting = useAppStore(state => state.setSetting);
    const step = useAppStore(state => state.step);

    const { start, analysing, progress } = useAnalysis();

    const [dialogOpen, setDialogOpen] = useState(false);
    const settingsRef = useRef<HTMLDetailsElement | null>(null);

    useRealtimeAnalysis();

    useEffect(() => {
        function onPointerDown(event: PointerEvent) {
            const menu = settingsRef.current;
            if (menu?.open && !menu.contains(event.target as Node)) {
                menu.open = false;
            }
        }

        function onMenuKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape" && settingsRef.current?.open) {
                settingsRef.current.open = false;
            }
        }

        document.addEventListener("pointerdown", onPointerDown);
        document.addEventListener("keydown", onMenuKeyDown);
        return () => {
            document.removeEventListener("pointerdown", onPointerDown);
            document.removeEventListener("keydown", onMenuKeyDown);
        };
    }, []);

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

                    <details className="settings-menu" ref={settingsRef}>
                        <summary
                            className="btn ghost"
                            title="Anzeige-Optionen"
                        >
                            <svg
                                viewBox="0 0 24 24"
                                width="16"
                                height="16"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="2"
                                strokeLinecap="round"
                                aria-hidden="true"
                            >
                                <path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0" />
                                <circle cx="16" cy="6" r="2" />
                                <circle cx="10" cy="12" r="2" />
                                <circle cx="18" cy="18" r="2" />
                            </svg>
                            Optionen
                        </summary>
                        <div className="settings-popover">
                            <span className="panel-title">Anzeige</span>
                            {SETTING_OPTIONS.map(option => (
                                <label
                                    key={option.key}
                                    className="setting-row"
                                >
                                    <input
                                        type="checkbox"
                                        checked={settings[option.key]}
                                        onChange={event => setSetting(
                                            option.key,
                                            event.target.checked
                                        )}
                                    />
                                    <span>{option.label}</span>
                                </label>
                            ))}
                        </div>
                    </details>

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
