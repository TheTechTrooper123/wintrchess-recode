import { Classification } from "@core/constants";

export interface ClassificationInfo {
    label: string;
    colour: string;
    description: string;
    icon: string;
}

function icon(name: string) {
    return `/img/classifications/${name}.png`;
}

export const classificationInfo: Record<Classification, ClassificationInfo> = {
    [Classification.BRILLIANT]: {
        label: "Brillant",
        colour: "#25c2a8",
        description: "Ein starker Zug, der schwer zu finden ist.",
        icon: icon("brilliant")
    },
    [Classification.CRITICAL]: {
        label: "Großartig",
        colour: "#6fa0c8",
        description: "Der einzige Zug, der die Stellung hält.",
        icon: icon("critical")
    },
    [Classification.BEST]: {
        label: "Bester Zug",
        colour: "#81b64c",
        description: "Der beste Zug laut Engine.",
        icon: icon("best")
    },
    [Classification.EXCELLENT]: {
        label: "Exzellent",
        colour: "#96bc4b",
        description: "Ein sehr guter Zug mit kaum Verlust.",
        icon: icon("excellent")
    },
    [Classification.OKAY]: {
        label: "Gut",
        colour: "#f0c419",
        description: "Ein solider Zug, aber nicht der beste.",
        icon: icon("okay")
    },
    [Classification.INACCURACY]: {
        label: "Ungenauigkeit",
        colour: "#f7b32b",
        description: "Ein kleiner Fehler, der Vorteil kostet.",
        icon: icon("inaccuracy")
    },
    [Classification.MISTAKE]: {
        label: "Fehler",
        colour: "#e58f2a",
        description: "Ein klarer Fehler mit deutlichem Verlust.",
        icon: icon("mistake")
    },
    [Classification.BLUNDER]: {
        label: "Grober Fehler",
        colour: "#d9534f",
        description: "Ein schwerer Fehler, der die Partie kippt.",
        icon: icon("blunder")
    },
    [Classification.THEORY]: {
        label: "Buch",
        colour: "#c2a37a",
        description: "Ein Zug aus der Eröffnungstheorie.",
        icon: icon("theory")
    },
    [Classification.FORCED]: {
        label: "Erzwungen",
        colour: "#a0a8b3",
        description: "Es gab keine echte Wahl.",
        icon: icon("forced")
    },
    [Classification.RISKY]: {
        label: "Riskant",
        colour: "#f7b32b",
        description: "Ein riskanter Zug mit guter Praxis-Aussicht.",
        icon: icon("risky")
    }
};

export const classificationOrder: Classification[] = [
    Classification.BRILLIANT,
    Classification.CRITICAL,
    Classification.BEST,
    Classification.EXCELLENT,
    Classification.OKAY,
    Classification.THEORY,
    Classification.INACCURACY,
    Classification.MISTAKE,
    Classification.BLUNDER,
    Classification.FORCED,
    Classification.RISKY
];
