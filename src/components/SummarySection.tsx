import {
    classificationInfo, classificationOrder
} from "@/lib/classifications";
import { clampPercent } from "@/lib/format";
import { estimatePerformanceRating } from "@/lib/coach";
import { useAppStore } from "@/store";

function AccuracyCard({
    side,
    name,
    value,
    moves
}: {
    side: string;
    name: string;
    value: number;
    moves: number;
}) {
    return (
        <div className="accuracy-card">
            <div className="accuracy-side">{side}</div>
            <div className="accuracy-name">{name}</div>
            <div className="accuracy-value">{clampPercent(value, 1)}%</div>
            {value > 0 && moves >= 5 && (
                <div
                    className="accuracy-rating"
                    title="Grob aus der Genauigkeit geschätzt, kein offizieller Chess.com-Wert."
                >
                    Leistungswert ≈ {estimatePerformanceRating(value)}
                </div>
            )}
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

    const whiteMoves = Object.values(summary.counts.white)
        .reduce<number>((sum, count) => sum + (count ?? 0), 0);
    const blackMoves = Object.values(summary.counts.black)
        .reduce<number>((sum, count) => sum + (count ?? 0), 0);

    return (
        <div className="summary">
            <div className="accuracy-row">
                <AccuracyCard
                    side="Weiß"
                    name={whiteName}
                    value={summary.whiteAccuracy}
                    moves={whiteMoves}
                />
                <AccuracyCard
                    side="Schwarz"
                    name={blackName}
                    value={summary.blackAccuracy}
                    moves={blackMoves}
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
