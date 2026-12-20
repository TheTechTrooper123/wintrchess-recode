import { useState } from "react";

import {
    ChessComGame, fetchChessComGames, formatTimeClass
} from "@/lib/chesscom";

interface ChessComSearchProps {
    onSelectGame: (game: ChessComGame, flipped: boolean) => void;
    onError: (message: string | null) => void;
}

const MONTH_NAMES = [
    "Januar", "Februar", "März", "April", "Mai", "Juni",
    "Juli", "August", "September", "Oktober", "November", "Dezember"
];

function ChessComSearch({ onSelectGame, onError }: ChessComSearchProps) {
    const now = new Date();
    const currentYear = now.getFullYear();
    const years = Array.from({ length: 11 }, (_, index) => currentYear - index);

    const [username, setUsername] = useState("");
    const [month, setMonth] = useState(now.getMonth() + 1);
    const [year, setYear] = useState(currentYear);
    const [searching, setSearching] = useState(false);
    const [games, setGames] = useState<ChessComGame[] | null>(null);
    const [note, setNote] = useState<string | null>(null);

    async function searchGames() {
        onError(null);
        setNote(null);
        setGames(null);

        const trimmedName = username.trim();
        if (!trimmedName) {
            onError("Bitte einen Chess.com-Benutzernamen eingeben.");
            return;
        }

        setSearching(true);

        try {
            const result = await fetchChessComGames(username, year, month);
            setGames(result);

            if (result.length === 0) {
                setNote(
                    `Keine Standard-Schach-Partien für „${trimmedName}“ `
                    + `im ${MONTH_NAMES[month - 1]} ${year} gefunden.`
                );
            }
        } catch (err) {
            onError(err instanceof Error ? err.message : "Unbekannter Fehler.");
        } finally {
            setSearching(false);
        }
    }

    function chooseGame(game: ChessComGame) {
        onError(null);

        // Put the searched player at the bottom of the board.
        const me = username.trim().toLowerCase();
        const flipped = game.black.trim().toLowerCase() === me
            && game.white.trim().toLowerCase() !== me;

        onSelectGame(game, flipped);
    }

    return (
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
                    {MONTH_NAMES.map((name, index) => (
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
                    {years.map(option => (
                        <option key={option} value={option}>{option}</option>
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

            {note && <p className="cc-note">{note}</p>}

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
                                    {game.whiteRating != null && ` (${game.whiteRating})`}
                                </span>
                                {" – "}
                                <span className="game-black">
                                    {game.black}
                                    {game.blackRating != null && ` (${game.blackRating})`}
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
    );
}

export default ChessComSearch;
