import { Classification } from "@core/constants";
import { StateTreeNode } from "@core/types";

/** The engine's preferred move in the position before the played move. */
export function getBestAlternative(node: StateTreeNode) {
    const playedSan = node.state.move?.san;
    if (!playedSan || !node.parent) return undefined;

    const topMove = node.parent.state.engineLines[0]?.moves[0]?.san;
    return topMove && topMove !== playedSan ? topMove : undefined;
}

/** Rough performance rating based on accuracy, like a Game Rating estimate. */
export function estimatePerformanceRating(accuracy: number) {
    const clamped = Math.max(0, Math.min(100, accuracy));
    return Math.round(400 + 2600 * Math.pow(clamped / 100, 1.8));
}

/** Short coaching text for the current move, in the style of Game Review. */
export function getCoachMessage(node: StateTreeNode, playerName: string) {
    const classification = node.state.classification;
    const san = node.state.move?.san;
    if (!classification || !san) return null;

    const best = getBestAlternative(node);
    const better = best ? ` Besser war ${best}.` : "";
    const opening = node.state.opening;

    switch (classification) {
        case Classification.BRILLIANT:
            return `${san} ist ein brillanter Zug! ${playerName} findet eine starke, schwer zu sehende Möglichkeit.`;
        case Classification.CRITICAL:
            return `${san} ist großartig – nur dieser Zug hält die Stellung.`;
        case Classification.BEST:
            return `${san} ist der beste Zug der Engine. Starke Wahl von ${playerName}.`;
        case Classification.EXCELLENT:
            return `${san} ist ein exzellenter Zug, fast so gut wie der beste.${better}`;
        case Classification.OKAY:
            return `${san} ist ein guter, solider Zug.${better}`;
        case Classification.THEORY:
            return `${san} ist ein Buchzug${opening ? ` (${opening})` : ""}.`;
        case Classification.INACCURACY:
            return `${san} ist eine Ungenauigkeit.${better}`;
        case Classification.MISTAKE:
            return `${san} ist ein Fehler.${better}`;
        case Classification.BLUNDER:
            return `${san} ist ein grober Fehler.${better || " Das kostet viel."}`;
        case Classification.FORCED:
            return `${san} war erzwungen – es gab kaum eine andere Wahl.`;
        case Classification.RISKY:
            return `${san} ist riskant, aber spielbar.${better}`;
    }

    return null;
}
