import React from "react";

import { Classification } from "@core/constants/Classification";
import { useAppStore } from "@/store";
import {
    classificationInfo,
    classificationOrder
} from "@/lib/classifications";

function clampAccuracy(value: number) {
    return Math.max(0, Math.min(100, Math.round(value * 10) / 10));
}

function AccuracyCard({
    side,
    name,
    value
}: {
    side: string;
    name: string;
    value: number;
}) {
    return (
        <div className="accuracy-card">
            <div className="accuracy-side">{side}</div>
            <div className="accuracy-name">{name}</div>
            <div className="accuracy-value">{clampAccuracy(value)}%</div>
        </div>
    );
}

function SummarySection() {
    const summary = useAppStore(state => state.summary);
    const whiteName = useAppStore(state => state.whiteName);
    const blackName = useAppStore(state => state.blackName);

    if (!summary) {
        return (
            <p className="hint">
                Noch keine Analyse. Klicke auf „Analysieren“, um alle Züge
                zu bewerten.
            </p>
        );
    }

    return (
        <div className="summary">
            <div className="accuracy-row">
                <AccuracyCard
                    side="Weiß"
                    name={whiteName}
                    value={summary.whiteAccuracy}
                />
                <AccuracyCard
                    side="Schwarz"
                    name={blackName}
                    value={summary.blackAccuracy}
                />
            </div>

            <div className="counts">
                {classificationOrder.map(classification => {
                    const white = summary.counts.white[classification] ?? 0;
                    const black = summary.counts.black[classification] ?? 0;

                    if (white + black === 0) return null;

                    const info = classificationInfo[classification];

                    return (
                        <div className="count-row" key={classification}>
                            <span className="count-label">
                                <img src={info.icon} alt="" />
                                {info.label}
                            </span>
                            <span className="count-value">{white}</span>
                            <span className="count-value">{black}</span>
                        </div>
                    );
                })}
            </div>

            <p className="hint">
                {summary.moveCount} Züge bewertet · Spalten: Weiß / Schwarz
            </p>
        </div>
    );
}

export default SummarySection;
