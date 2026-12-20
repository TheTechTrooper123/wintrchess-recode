import { useEffect, useRef, useState } from "react";

import { useAppStore } from "@/store";
import type { SettingKey } from "@/store";
import { useAnalysis } from "@/hooks/useAnalysis";
import { useRealtimeAnalysis } from "@/hooks/useRealtimeAnalysis";
import BoardPanel from "@/components/BoardPanel";
import SidePanel from "@/components/SidePanel";
import LoadGameDialog, { type LoadGameTab } from "@/components/LoadGameDialog";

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
    const [dialogTab, setDialogTab] = useState<LoadGameTab>("chesscom");
    const settingsRef = useRef<HTMLDetailsElement | null>(null);
    const dialogTriggerRef = useRef<HTMLElement | null>(null);

    function openDialog(tab: LoadGameTab, trigger: HTMLElement) {
        dialogTriggerRef.current = trigger;
        useAppStore.getState().pausePlayback();
        setDialogTab(tab);
        setDialogOpen(true);
    }

    function closeDialog() {
        const trigger = dialogTriggerRef.current;
        dialogTriggerRef.current = null;
        setDialogOpen(false);

        if (trigger) {
            requestAnimationFrame(() => trigger.focus());
        }
    }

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
        if (!dialogOpen) return;

        function onDialogKeyDown(event: KeyboardEvent) {
            if (event.key === "Escape") {
                event.preventDefault();
                closeDialog();
            }
        }

        window.addEventListener("keydown", onDialogKeyDown);
        return () => window.removeEventListener("keydown", onDialogKeyDown);
    }, [dialogOpen]);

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
                            aria-label="Tiefe"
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
                    <div className="load-actions">
                        <button
                            className="btn ghost"
                            onClick={event => openDialog("pgn", event.currentTarget)}
                            title="Partie als PGN oder FEN laden"
                        >
                            <span className="btn-label-wide">PGN / FEN laden</span>
                            <span className="btn-label-compact">PGN / FEN</span>
                        </button>
                        <button
                            className="btn accent"
                            onClick={event => openDialog("chesscom", event.currentTarget)}
                            title="Partie direkt von Chess.com laden"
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
                                <path d="M12 3v11" />
                                <path d="m8 10 4 4 4-4" />
                                <path d="M5 17v2a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-2" />
                            </svg>
                            <span className="btn-label-wide">
                                Chess.com-Partie laden
                            </span>
                            <span className="btn-label-compact">
                                Chess.com laden
                            </span>
                        </button>
                    </div>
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
                <LoadGameDialog
                    initialTab={dialogTab}
                    onClose={closeDialog}
                />
            )}
        </div>
    );
}

export default App;
