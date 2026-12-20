import React, { useMemo } from "react";

import { findNodeRecursively } from "@core/types/game/position/StateTreeNode";
import { useAppStore } from "@/store";
import { classificationInfo } from "@/lib/classifications";
import MoveList from "./MoveList";
import EnginePanel from "./EnginePanel";
import SummarySection from "./SummarySection";

function CurrentMoveCard() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);

    const node = useMemo(() => findNodeRecursively(
        root,
        candidate => candidate.id === currentNodeId
    ) ?? root, [root, currentNodeId]);

    const classification = node.state.classification;
    const info = classification ? classificationInfo[classification] : null;
    const opening = node.state.opening;

    return (
        <div className="current-card">
            <div className="current-move-head">
                <span className="current-san">
                    {node.state.move?.san ?? "Startstellung"}
                </span>

                {node.state.move && (
                    info ? (
                        <span
                            className="badge"
                            style={{
                                color: info.colour,
                                borderColor: `${info.colour}55`,
                                backgroundColor: `${info.colour}1a`
                            }}
                        >
                            <img src={info.icon} alt="" />
                            {info.label}
                        </span>
                    ) : (
                        <span className="badge neutral">Nicht bewertet</span>
                    )
                )}

                {node.state.accuracy != null && (
                    <span className="current-accuracy">
                        {Math.max(
                            0,
                            Math.min(100, Math.round(node.state.accuracy))
                        )} % Genauigkeit
                    </span>
                )}
            </div>

            {node.state.move && info && (
                <p className="current-desc">{info.description}</p>
            )}

            {opening && <p className="opening">Eröffnung: {opening}</p>}
        </div>
    );
}

function SidePanel() {
    return (
        <div className="side-panel">
            <CurrentMoveCard />
            <MoveList />
            <EnginePanel />
            <div className="summary-wrap">
                <div className="panel-title">Übersicht</div>
                <SummarySection />
            </div>
        </div>
    );
}

export default SidePanel;
