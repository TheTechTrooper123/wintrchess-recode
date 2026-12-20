import { useMemo } from "react";

import { getNodeChain } from "@core/tree";
import { classificationInfo } from "@/lib/classifications";
import { clampPercent } from "@/lib/format";
import { getKeyMoments } from "@/lib/review";
import { useAppStore } from "@/store";

function KeyMoments() {
    const root = useAppStore(state => state.root);
    const summary = useAppStore(state => state.summary);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const setCurrentNode = useAppStore(state => state.setCurrentNode);

    const moments = useMemo(
        () => summary ? getKeyMoments(root) : [],
        [root, summary]
    );
    const nodeIndex = useMemo(
        () => getNodeChain(root).findIndex(node => node.id === currentNodeId),
        [root, currentNodeId]
    );

    if (!summary) return null;

    const prevMoment = [...moments].reverse().find(m => m.index < nodeIndex);
    const nextMoment = moments.find(m => m.index > nodeIndex);

    return (
        <div className="key-moments">
            <div className="key-moments-head">
                <div className="panel-title">Schlüsselmomente</div>
                <div className="key-moments-nav">
                    <button
                        className="mini-btn"
                        disabled={!prevMoment}
                        onClick={() => prevMoment && setCurrentNode(prevMoment.id)}
                        title="Vorheriger Schlüsselmoment"
                        aria-label="Vorheriger Schlüsselmoment"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M15 5l-7 7 7 7" />
                        </svg>
                    </button>
                    <button
                        className="mini-btn"
                        disabled={!nextMoment}
                        onClick={() => nextMoment && setCurrentNode(nextMoment.id)}
                        title="Nächster Schlüsselmoment"
                        aria-label="Nächster Schlüsselmoment"
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="14"
                            height="14"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2.5"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            aria-hidden="true"
                        >
                            <path d="M9 5l7 7-7 7" />
                        </svg>
                    </button>
                </div>
            </div>

            {moments.length === 0 ? (
                <p className="hint">Keine auffälligen Schlüsselmomente.</p>
            ) : (
                <div className="key-moment-list">
                    {moments.map(moment => {
                        const info = classificationInfo[moment.classification];

                        return (
                            <button
                                key={moment.id}
                                className={`key-moment${
                                    moment.id === currentNodeId ? " active" : ""
                                }`}
                                onClick={() => setCurrentNode(moment.id)}
                                title={info.description}
                            >
                                <img src={info.icon} alt="" />
                                <span className="key-moment-move">
                                    {moment.label}
                                </span>
                                <span
                                    className="key-moment-label"
                                    style={{ color: info.colour }}
                                >
                                    {info.label}
                                </span>
                                {moment.accuracy != null && (
                                    <span className="key-moment-acc">
                                        {clampPercent(moment.accuracy)}
                                    </span>
                                )}
                            </button>
                        );
                    })}
                </div>
            )}
        </div>
    );
}

export default KeyMoments;
