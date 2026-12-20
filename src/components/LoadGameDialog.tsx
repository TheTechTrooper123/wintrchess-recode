import React, { useState } from "react";

import {
    createTreeFromFen,
    parsePgn
} from "@/lib/analysis";
import {
    ChessComError,
    ChessComGame,
    fetchChessComGames,
    formatTimeClass
} from "@/lib/chesscom";
import { samples } from "@/lib/samples";
import { useAppStore } from "@/store";

interface LoadGameDialogProps {
    onClose: () => void;
}

type Tab = "pgn" | "fen" | "chesscom";

const monthNames = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
];

function LoadGameDialog({ onClose }: LoadGameDialogProps) {
    const loadGame = useAppStore(state => state.loadGame);

    const now = new Date();
    const currentYear = now.getFullYear();

    const [tab, setTab] = useState<Tab>("pgn");
    const [pgn, setPgn] = useState("");
    const [fen, setFen] = useState("");
    const [error, setError] = useState<string | null>(null);

    const [username, setUsername] = useState("");
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(currentYear);
    const [searching, setSearching] = useState(false);
    const [games, setGames] = useState<ChessComGame[] | null>(null);
    const [searchNote, setSearchNote] = useState<string | null>(null);

    const years: number[] = [];
    for (let y = currentYear; y >= currentYear - 10; y--) years.push(y);

    function loadPgnText(text: string, flipped?: boolean) {
        try {
            const game = parsePgn(text);
            loadGame({ ...game, flipped });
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

        if (tab === "chesscom") return;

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

    async function searchGames() {
        setError(null);
        setSearchNote(null);
        setGames(null);

        if (!username.trim()) {
            setError("Bitte einen Chess.com-Benutzernamen eingeben.");
            return;
        }

        setSearching(true);

        try {
            const result = await fetchChessComGames(username, year, month);
            setGames(result);

            if (result.length === 0) {
                setSearchNote(
                    `Keine Standard-Schach-Partien für „${username.trim()}“ `
                    + `im ${monthNames[month - 1]} ${year} gefunden.`
                );
            }
        } catch (err) {
            setError(
                err instanceof ChessComError || err instanceof Error
                    ? err.message
                    : "Unbekannter Fehler."
            );
        } finally {
            setSearching(false);
        }
    }

    function chooseGame(game: ChessComGame) {
        setError(null);

        // Put the searched player at the bottom of the board.
        const me = username.trim().toLowerCase();
        const flipped = game.black.trim().toLowerCase() === me
            && game.white.trim().toLowerCase() !== me;

        loadPgnText(game.pgn, flipped);
    }

    function selectTab(next: Tab) {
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
                    <button
                        className={tab === "pgn" ? "tab active" : "tab"}
                        onClick={() => selectTab("pgn")}
                    >
                        PGN
                    </button>
                    <button
                        className={tab === "fen" ? "tab active" : "tab"}
                        onClick={() => selectTab("fen")}
                    >
                        FEN
                    </button>
                    <button
                        className={tab === "chesscom" ? "tab active" : "tab"}
                        onClick={() => selectTab("chesscom")}
                    >
                        Chess.com
                    </button>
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
                    <div className="cc-panel">
                        <div className="cc-fields">
                            <input
                                className="text-input"
                                type="text"
                                placeholder="Chess.com-Benutzername"
                                value={username}
                                onChange={event => setUsername(event.target.value)}
                                onKeyDown={event => {
                                    if (event.key === "Enter") searchGames();
                                }}
                                spellCheck={false}
                                autoFocus
                            />
                            <select
                                className="text-input select"
                                value={month}
                                onChange={event => setMonth(Number(event.target.value))}
                                aria-label="Monat"
                            >
                                {monthNames.map((name, index) => (
                                    <option key={name} value={index + 1}>
                                        {name}
                                    </option>
                                ))}
                            </select>
                            <select
                                className="text-input select"
                                value={year}
                                onChange={event => setYear(Number(event.target.value))}
                                aria-label="Jahr"
                            >
                                {years.map(y => (
                                    <option key={y} value={y}>{y}</option>
                                ))}
                            </select>
                            <button
                                className="btn primary"
                                onClick={() => searchGames()}
                                disabled={searching}
                            >
                                {searching ? "Suche…" : "Suchen"}
                            </button>
                        </div>

                        {searching && (
                            <p className="cc-note">
                                <span className="spinner" /> Partien werden geladen…
                            </p>
                        )}

                        {searchNote && <p className="cc-note">{searchNote}</p>}

                        {games && games.length > 0 && (
                            <div className="game-list">
                                {games.map(game => (
                                    <button
                                        key={game.url || game.pgn.slice(0, 60)}
                                        className="game-item"
                                        onClick={() => chooseGame(game)}
                                    >
                                        <span className="game-players">
                                            <span className="game-white">
                                                {game.white}
                                            </span>
                                            {" – "}
                                            <span className="game-black">
                                                {game.black}
                                            </span>
                                        </span>
                                        <span className="game-meta">
                                            {game.endTime > 0
                                                && new Date(game.endTime * 1000)
                                                    .toLocaleDateString("de-DE")}
                                            {game.timeClass
                                                && ` · ${formatTimeClass(game.timeClass)}`}
                                        </span>
                                    </button>
                                ))}
                            </div>
                        )}
                    </div>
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
