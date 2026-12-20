import { useId, useMemo } from "react";

import { stringifyEvaluation } from "@core/chess";
import { classificationInfo } from "@/lib/classifications";
import { KEY_MOMENT_CLASSES, getReviewPoints } from "@/lib/review";
import { useAppStore } from "@/store";

const WIDTH = 320;
const HEIGHT = 96;
const PAD_X = 6;
const PAD_Y = 10;
const MAX_PAWNS = 5;

function ReviewGraph() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const setCurrentNode = useAppStore(state => state.setCurrentNode);
    const clipPrefix = useId().replace(/:/g, "");

    const points = useMemo(() => getReviewPoints(root), [root]);
    const currentIndex = points.findIndex(point => point.id === currentNodeId);
    const currentPoint = currentIndex >= 0 ? points[currentIndex] : undefined;

    const innerWidth = WIDTH - PAD_X * 2;
    const innerHeight = HEIGHT - PAD_Y * 2;
    const midY = HEIGHT / 2;
    const canDraw = points.length >= 2
        && points.some(point => point.value !== null);

    const coords = points.map((point, index) => {
        const x = points.length > 1
            ? PAD_X + (index / (points.length - 1)) * innerWidth
            : WIDTH / 2;
        const value = Math.max(
            -MAX_PAWNS,
            Math.min(MAX_PAWNS, point.value ?? 0)
        );
        const y = midY - (value / MAX_PAWNS) * (innerHeight / 2);
        return { x, y };
    });

    const curve = coords
        .map((coord, index) => (
            `${index === 0 ? "M" : "L"} ${coord.x.toFixed(1)} ${coord.y.toFixed(1)}`
        ))
        .join(" ");
    const firstX = coords[0]?.x ?? PAD_X;
    const lastX = coords.at(-1)?.x ?? PAD_X;
    const area = `${curve} L ${lastX} ${midY} L ${firstX} ${midY} Z`;

    function bandStart(index: number) {
        if (index === 0) return 0;
        return (coords[index - 1].x + coords[index].x) / 2;
    }

    function bandWidth(index: number) {
        const end = index === points.length - 1
            ? WIDTH
            : (coords[index + 1].x + coords[index].x) / 2;
        return Math.max(1, end - bandStart(index));
    }

    function evalLabel(point: (typeof points)[number]) {
        if (point.isCheckmate) {
            return point.value !== null && point.value > 0 ? "1-0" : "0-1";
        }
        return point.evaluation
            ? stringifyEvaluation(point.evaluation, true, 1)
            : null;
    }

    function navigateWithKeyboard(
        event: React.KeyboardEvent,
        nodeId: string
    ) {
        if (event.key !== "Enter" && event.key !== " ") return;
        event.preventDefault();
        setCurrentNode(nodeId);
    }

    return (
        <div className="graph-card">
            <div className="graph-head">
                <span className="panel-title">Auswertung</span>
                {currentPoint && evalLabel(currentPoint) && (
                    <span className="graph-eval">
                        {evalLabel(currentPoint)}
                    </span>
                )}
            </div>

            {!canDraw ? (
                <p className="hint">
                    {points.length < 2
                        ? "Lade eine Partie mit Zügen."
                        : "Starte die Analyse, um den Verlauf zu sehen."}
                </p>
            ) : (
                <div className="graph-body">
                    <svg
                        viewBox={`0 0 ${WIDTH} ${HEIGHT}`}
                        role="group"
                        aria-label="Bewertungsverlauf der Partie"
                    >
                        <defs>
                            <clipPath id={`${clipPrefix}-above`}>
                                <rect x="0" y="0" width={WIDTH} height={midY} />
                            </clipPath>
                            <clipPath id={`${clipPrefix}-below`}>
                                <rect
                                    x="0"
                                    y={midY}
                                    width={WIDTH}
                                    height={midY}
                                />
                            </clipPath>
                        </defs>

                        <rect
                            x="0"
                            y="0"
                            width={WIDTH}
                            height={HEIGHT}
                            className="graph-bg"
                        />
                        <path
                            d={area}
                            fill="rgba(255, 255, 255, 0.82)"
                            clipPath={`url(#${clipPrefix}-above)`}
                        />
                        <path
                            d={area}
                            fill="#151412"
                            clipPath={`url(#${clipPrefix}-below)`}
                        />
                        <line
                            x1="0"
                            y1={midY}
                            x2={WIDTH}
                            y2={midY}
                            className="graph-mid"
                        />
                        <path d={curve} className="graph-line" />

                        {coords.map((_, index) => {
                            const point = points[index];
                            const suffix = evalLabel(point);

                            return (
                                <rect
                                    key={point.id}
                                    x={bandStart(index)}
                                    y="0"
                                    width={bandWidth(index)}
                                    height={HEIGHT}
                                    className="graph-band"
                                    tabIndex={0}
                                    role="button"
                                    aria-label={
                                        `${point.moveLabel}${suffix ? `, Bewertung ${suffix}` : ""}`
                                    }
                                    onClick={() => setCurrentNode(point.id)}
                                    onKeyDown={event => navigateWithKeyboard(
                                        event,
                                        point.id
                                    )}
                                >
                                    <title>{`${point.moveLabel}${suffix ? ` · ${suffix}` : ""}`}</title>
                                </rect>
                            );
                        })}

                        {coords.map((coord, index) => {
                            const classification = points[index].classification;
                            if (!classification || !KEY_MOMENT_CLASSES.has(classification)) {
                                return null;
                            }

                            return (
                                <circle
                                    key={`marker-${points[index].id}`}
                                    cx={coord.x}
                                    cy={coord.y}
                                    r="2.5"
                                    fill={classificationInfo[classification].colour}
                                    className="graph-moment"
                                />
                            );
                        })}

                        {currentIndex >= 0 && coords[currentIndex] && (
                            <circle
                                cx={coords[currentIndex].x}
                                cy={coords[currentIndex].y}
                                r="4"
                                className="graph-marker"
                            />
                        )}
                    </svg>
                    <div className="graph-legend">
                        <span>Weiß</span>
                        <span>Schwarz</span>
                    </div>
                </div>
            )}
        </div>
    );
}

export default ReviewGraph;
