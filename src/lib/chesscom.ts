export interface ChessComGame {
    url: string;
    pgn: string;
    timeClass: string;
    white: string;
    black: string;
    result: string;
    endTime: number;
}

export class ChessComError extends Error {}

const timeClassLabels: Record<string, string> = {
    bullet: "Bullet",
    blitz: "Blitz",
    rapid: "Rapid",
    daily: "Täglich"
};

export function formatTimeClass(timeClass: string): string {
    return timeClassLabels[timeClass] ?? timeClass;
}

const DIRECT_BASE = "https://api.chess.com";
const PROXY_BASE = "/chesscom-api";

/**
 * Fetch a path from the Chess.com API. In development the Vite proxy is
 * used first because the direct call may be blocked by Cloudflare. In
 * production the browser calls the API directly (Cloudflare allows normal
 * browsers); the proxy path stays as a fallback.
 */
async function fetchChessCom(path: string): Promise<Response> {
    const bases = import.meta.env.DEV
        ? [PROXY_BASE, DIRECT_BASE]
        : [DIRECT_BASE, PROXY_BASE];

    for (const base of bases) {
        try {
            const response = await fetch(base + path);

            // A static host answers unknown paths with HTML (the index page).
            const type = response.headers.get("content-type") ?? "";
            if (response.ok && !type.includes("json")) continue;

            return response;
        } catch {
            // Try the next base URL.
        }
    }

    throw new ChessComError(
        "Chess.com ist nicht erreichbar. Prüfe deine Internetverbindung."
    );
}

/**
 * Load the games of a player for one month from the public Chess.com API.
 */
export async function fetchChessComGames(
    username: string,
    year: number,
    month: number
): Promise<ChessComGame[]> {
    const user = username.trim().toLowerCase();

    if (!user) {
        throw new ChessComError("Bitte einen Chess.com-Benutzernamen eingeben.");
    }

    const monthPart = String(month).padStart(2, "0");
    const path = "/pub/player/"
        + `${encodeURIComponent(user)}/games/${year}/${monthPart}`;

    const response = await fetchChessCom(path);

    if (response.status === 404) {
        // Could be an unknown user or a month without games.
        try {
            const userResponse = await fetchChessCom(
                "/pub/player/" + encodeURIComponent(user)
            );

            if (userResponse.status === 404) {
                throw new ChessComError("Benutzer nicht gefunden.");
            }
        } catch (error) {
            if (error instanceof ChessComError) throw error;
        }

        return [];
    }

    if (!response.ok) {
        throw new ChessComError(
            `Chess.com antwortete mit Fehler ${response.status}.`
        );
    }

    let data: unknown;

    try {
        data = await response.json();
    } catch {
        throw new ChessComError("Antwort von Chess.com konnte nicht gelesen werden.");
    }

    const rawGames = (
        data as { games?: unknown[] }
    )?.games;

    if (!Array.isArray(rawGames)) return [];

    return rawGames
        .filter(game => {
            const rules = (game as { rules?: string }).rules;
            return !rules || rules === "chess";
        })
        .map(game => {
            const g = game as {
                url?: string;
                pgn?: string;
                time_class?: string;
                rules?: string;
                end_time?: number;
                white?: { username?: string };
                black?: { username?: string };
            };

            return {
                url: g.url ?? "",
                pgn: g.pgn ?? "",
                timeClass: g.time_class ?? "",
                white: g.white?.username ?? "Weiß",
                black: g.black?.username ?? "Schwarz",
                result: "*",
                endTime: g.end_time ?? 0
            };
        })
        .filter(game => game.pgn.length > 0)
        .reverse();
}
