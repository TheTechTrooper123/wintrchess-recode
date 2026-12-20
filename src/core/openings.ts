import openings from "./resources/openings.json" with { type: "json" };

const openingDatabase = openings as Record<string, string>;

/** Opening name for a FEN, based on the piece placement only. */
export function getOpeningName(fen: string): string | undefined {
    const placement = fen.split(" ")[0];
    return placement ? openingDatabase[placement] : undefined;
}
