import { useState } from "react";

import { createTreeFromFen, parsePgn } from "@/lib/analysis";
import { samples } from "@/lib/samples";
import { useAppStore } from "@/store";
import ChessComSearch from "./ChessComSearch";

export type LoadGameTab = "chesscom" | "pgn" | "fen";

interface LoadGameDialogProps {
    onClose: () => void;
    initialTab?: LoadGameTab;
}

const TABS: LoadGameTab[] = ["chesscom", "pgn", "fen"];
const TAB_LABELS: Record<LoadGameTab, string> = {
    chesscom: "Chess.com",
    pgn: "PGN",
    fen: "FEN"
};

function LoadGameDialog({
    onClose,
    initialTab = "chesscom"
}: LoadGameDialogProps) {
    const loadGame = useAppStore(state => state.loadGame);

    const [tab, setTab] = useState<LoadGameTab>(initialTab);
    const [pgn, setPgn] = useState("");
    const [fen, setFen] = useState("");
    const [error, setError] = useState<string | null>(null);

    function showError(err: unknown) {
        setError(err instanceof Error ? err.message : "Unbekannter Fehler.");
    }

    function loadPgnText(
        text: string,
        options?: {
            flipped?: boolean;
            whiteRating?: number;
            blackRating?: number;
        }
    ) {
        try {
            const game = parsePgn(text);
            loadGame({
                ...game,
                flipped: options?.flipped,
                whiteRating: game.whiteRating ?? options?.whiteRating,
                blackRating: game.blackRating ?? options?.blackRating
            });
            onClose();
        } catch (err) {
            showError(err);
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

        if (tab === "chesscom") return;

        try {
            loadGame({
                root: createTreeFromFen(fen.trim()),
                white: "Weiß",
                black: "Schwarz"
            });
            onClose();
        } catch {
            setError("Ungültige FEN-Stellung.");
        }
    }

    function selectTab(next: LoadGameTab) {
        setTab(next);
        setError(null);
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
                    {TABS.map(tabName => (
                        <button
                            key={tabName}
                            className={tab === tabName ? "tab active" : "tab"}
                            onClick={() => selectTab(tabName)}
                        >
                            {TAB_LABELS[tabName]}
                        </button>
                    ))}
                </div>

                {tab === "pgn" && (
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
                )}

                {tab === "fen" && (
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

                {tab === "chesscom" && (
                    <ChessComSearch
                        onSelectGame={(game, flipped) => loadPgnText(game.pgn, {
                            flipped,
                            whiteRating: game.whiteRating,
                            blackRating: game.blackRating
                        })}
                        onError={setError}
                    />
                )}

                {error && <p className="error">{error}</p>}

                {tab !== "chesscom" && (
                    <div className="dialog-actions">
                        <button className="btn primary" onClick={submit}>
                            Laden
                        </button>
                    </div>
                )}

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
