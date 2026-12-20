import React, { useState } from "react";

import {
    createTreeFromFen,
    parsePgn
} from "@/lib/analysis";
import { samples } from "@/lib/samples";
import { useAppStore } from "@/store";

interface LoadGameDialogProps {
    onClose: () => void;
}

function LoadGameDialog({ onClose }: LoadGameDialogProps) {
    const loadGame = useAppStore(state => state.loadGame);

    const [tab, setTab] = useState<"pgn" | "fen">("pgn");
    const [pgn, setPgn] = useState("");
    const [fen, setFen] = useState("");
    const [error, setError] = useState<string | null>(null);

    function loadPgnText(text: string) {
        try {
            const game = parsePgn(text);
            loadGame(game);
            onClose();
        } catch (err) {
            setError(
                err instanceof Error ? err.message : "Unbekannter Fehler."
            );
        }
    }

    function submit() {
        setError(null);

        if (tab === "pgn") {
            if (!pgn.trim()) {
                setError("Bitte ein PGN einfügen.");
                return;
            }

            loadPgnText(pgn);
            return;
        }

        try {
            const root = createTreeFromFen(fen.trim());

            loadGame({
                root,
                white: "Weiß",
                black: "Schwarz",
                result: "*"
            });
            onClose();
        } catch {
            setError("Ungültige FEN-Stellung.");
        }
    }

    return (
        <div
            className="dialog-backdrop"
            onMouseDown={event => {
                if (event.target === event.currentTarget) onClose();
            }}
        >
            <div className="dialog" role="dialog" aria-modal="true">
                <div className="dialog-head">
                    <h2>Partie laden</h2>
                    <button
                        className="icon-btn"
                        onClick={onClose}
                        aria-label="Schließen"
                    >
                        ✕
                    </button>
                </div>

                <div className="tabs">
                    <button
                        className={tab === "pgn" ? "tab active" : "tab"}
                        onClick={() => {
                            setTab("pgn");
                            setError(null);
                        }}
                    >
                        PGN
                    </button>
                    <button
                        className={tab === "fen" ? "tab active" : "tab"}
                        onClick={() => {
                            setTab("fen");
                            setError(null);
                        }}
                    >
                        FEN
                    </button>
                </div>

                {tab === "pgn" ? (
                    <textarea
                        className="input-area"
                        placeholder={
                            "[White \"Weiß\"]\n[Black \"Schwarz\"]\n\n"
                            + "1. e4 e5 2. Nf3 Nc6 ..."
                        }
                        value={pgn}
                        onChange={event => setPgn(event.target.value)}
                        spellCheck={false}
                    />
                ) : (
                    <textarea
                        className="input-area small"
                        placeholder={
                            "rnbqkbnr/pppppppp/8/8/8/8/"
                            + "PPPPPPPP/RNBQKBNR w KQkq - 0 1"
                        }
                        value={fen}
                        onChange={event => setFen(event.target.value)}
                        spellCheck={false}
                    />
                )}

                {error && <p className="error">{error}</p>}

                <div className="dialog-actions">
                    <button className="btn primary" onClick={submit}>
                        Laden
                    </button>
                </div>

                <div className="samples">
                    <span className="samples-title">Beispielpartien</span>
                    {samples.map(sample => (
                        <button
                            key={sample.name}
                            className="sample-btn"
                            onClick={() => loadPgnText(sample.pgn)}
                        >
                            {sample.name}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default LoadGameDialog;
