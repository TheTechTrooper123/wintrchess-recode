import React, { useMemo } from "react";

import PieceColour from "@core/constants/PieceColour";
import {
    StateTreeNode,
    getNodeChain,
    getNodeMoveNumber
} from "@core/types/game/position/StateTreeNode";
import { useAppStore } from "@/store";
import { classificationInfo } from "@/lib/classifications";

interface MoveRow {
    number: number;
    white?: StateTreeNode;
    black?: StateTreeNode;
}

function MoveCell({
    node,
    active,
    onSelect
}: {
    node?: StateTreeNode;
    active: boolean;
    onSelect: (id: string) => void;
}) {
    if (!node?.state.move) {
        return <span className="move-cell empty" />;
    }

    const classification = node.state.classification;
    const info = classification ? classificationInfo[classification] : null;

    return (
        <button
            className={`move-cell${active ? " active" : ""}`}
            onClick={() => onSelect(node.id)}
            title={info?.description}
        >
            {info && (
                <img src={info.icon} alt={info.label} className="move-icon" />
            )}
            <span className="move-san">{node.state.move.san}</span>
            {node.state.accuracy != null && (
                <span className="move-accuracy">
                    {Math.max(
                        0,
                        Math.min(100, Math.round(node.state.accuracy))
                    )}
                </span>
            )}
        </button>
    );
}

function MoveList() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const setCurrentNode = useAppStore(state => state.setCurrentNode);

    const moves = useMemo(
        () => getNodeChain(root).filter(node => node.parent),
        [root]
    );

    const rows = useMemo(() => {
        const result: MoveRow[] = [];

        for (const node of moves) {
            const number = Math.floor(
                getNodeMoveNumber(node, root.state.fen)
            );
            const colour = node.state.moveColour === PieceColour.BLACK
                ? "black"
                : "white";

            let row = result.at(-1);

            if (
                !row
                || row.number !== number
                || (colour === "white" && row.white)
            ) {
                row = { number };
                result.push(row);
            }

            row[colour] = node;
        }

        return result;
    }, [moves, root.state.fen]);

    return (
        <div className="movelist">
            <div className="panel-title">Züge</div>

            {moves.length === 0 ? (
                <p className="hint">
                    Noch keine Züge. Lade eine Partie oder ziehe eine Figur.
                </p>
            ) : (
                <div className="move-rows">
                    {rows.map(row => (
                        <div className="move-row" key={row.number}>
                            <span className="move-number">{row.number}.</span>
                            <MoveCell
                                node={row.white}
                                active={row.white?.id === currentNodeId}
                                onSelect={setCurrentNode}
                            />
                            <MoveCell
                                node={row.black}
                                active={row.black?.id === currentNodeId}
                                onSelect={setCurrentNode}
                            />
                        </div>
                    ))}
                </div>
            )}
        </div>
    );
}

export default MoveList;
