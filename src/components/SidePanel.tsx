import { useMemo } from "react";

import { PieceColour } from "@core/constants";
import { findNodeById } from "@core/tree";
import { classificationInfo } from "@/lib/classifications";
import { clampPercent } from "@/lib/format";
import { getCoachMessage } from "@/lib/coach";
import { useAppStore } from "@/store";
import MoveList from "./MoveList";
import EnginePanel from "./EnginePanel";
import SummarySection from "./SummarySection";
import ReviewGraph from "./ReviewGraph";
import KeyMoments from "./KeyMoments";

function CurrentMoveCard() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const whiteName = useAppStore(state => state.whiteName);
    const blackName = useAppStore(state => state.blackName);
    const showFeedback = useAppStore(
        state => state.settings.showMoveFeedback
    );

    const node = useMemo(
        () => findNodeById(root, currentNodeId),
        [root, currentNodeId]
    );

    const classification = node.state.classification;
    const info = classification ? classificationInfo[classification] : null;
    const opening = node.state.opening;

    const playerName = node.state.moveColour === PieceColour.BLACK
        ? blackName
        : whiteName;
    const coach = showFeedback ? getCoachMessage(node, playerName) : null;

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
                        {clampPercent(node.state.accuracy)} % Genauigkeit
                    </span>
                )}
            </div>

            {coach && (
                <p className="current-desc coach-text">
                    <span className="coach-name">Coach</span>
                    {coach}
                </p>
            )}

            {opening && <p className="opening">Eröffnung: {opening}</p>}
        </div>
    );
}

function SidePanel() {
    const showEngineLines = useAppStore(
        state => state.settings.showEngineLines
    );

    return (
        <div className="side-panel">
            <CurrentMoveCard />
            <ReviewGraph />
            <MoveList />
            <KeyMoments />
            {showEngineLines && <EnginePanel />}
            <div className="summary-wrap">
                <div className="panel-title">Übersicht</div>
                <SummarySection />
            </div>
        </div>
    );
}

export default SidePanel;
