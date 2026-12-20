import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Chess, PieceSymbol, Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import { Arrow, Piece } from "react-chessboard/dist/chessboard/types";

import { isMovePromotion, parseUciMove, stringifyEvaluation } from "@core/chess";
import { findNodeById } from "@core/tree";
import { Evaluation } from "@core/types";
import { useAppStore } from "@/store";
import type { StepTarget } from "@/store";

function evaluationShare(evaluation: Evaluation) {
    if (evaluation.type === "mate") {
        if (evaluation.value > 0) return 1;
        if (evaluation.value < 0) return 0;
        return 0.5;
    }

    return 1 / (1 + Math.exp(-0.0035 * evaluation.value));
}

function EvalBar({ share, flipped }: { share: number; flipped: boolean }) {
    return (
        <div className="eval-bar" title="Bewertung der Engine (Weiß = hell)">
            <div
                className="eval-white"
                style={{
                    height: `${share * 100}%`,
                    top: flipped ? 0 : "auto",
                    bottom: flipped ? "auto" : 0
                }}
            />
            <div className="eval-mid" />
        </div>
    );
}

function PlayerLabel({
    name,
    colour,
    isTurn
}: {
    name: string;
    colour: "white" | "black";
    isTurn: boolean;
}) {
    return (
        <>
            <span className="player-dot" data-colour={colour} />
            <span className="player-name">{name}</span>
            {isTurn && <span className="turn-tag">am Zug</span>}
        </>
    );
}

const NAV_BUTTONS: {
    target: StepTarget;
    icon: string;
    label: string;
    usesPrev: boolean;
}[] = [
    { target: "start", icon: "⏮", label: "Zum Anfang", usesPrev: true },
    { target: "prev", icon: "◀", label: "Zug zurück", usesPrev: true },
    { target: "next", icon: "▶", label: "Zug vor", usesPrev: false },
    { target: "end", icon: "⏭", label: "Zum Ende", usesPrev: false }
];

function getPieceType(piece: string) {
    return piece.charAt(1).toLowerCase() as PieceSymbol;
}

function BoardPanel() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const flipped = useAppStore(state => state.flipped);
    const lines = useAppStore(state => state.realtimeLines);
    const addMove = useAppStore(state => state.addMove);
    const step = useAppStore(state => state.step);
    const whiteName = useAppStore(state => state.whiteName);
    const blackName = useAppStore(state => state.blackName);

    const node = useMemo(
        () => findNodeById(root, currentNodeId),
        [root, currentNodeId]
    );

    const fen = node.state.fen;
    const chess = useMemo(() => new Chess(fen), [fen]);

    const hasPrev = Boolean(node.parent);
    const hasNext = node.children.length > 0;

    const [selected, setSelected] = useState<Square | null>(null);
    const [heldPromotion, setHeldPromotion] = useState<{
        from: Square;
        to: Square;
    } | null>(null);
    const [boardSize, setBoardSize] = useState(520);
    const measureRef = useRef<HTMLDivElement | null>(null);

    useEffect(() => {
        setSelected(null);
        setHeldPromotion(null);
    }, [fen]);

    useEffect(() => {
        const element = measureRef.current;
        if (!element) return;

        function measure() {
            if (!element) return;
            const width = element.clientWidth;
            setBoardSize(Math.max(240, Math.floor(Math.min(width - 30, 600))));
        }

        measure();

        const observer = new ResizeObserver(measure);
        observer.observe(element);
        return () => observer.disconnect();
    }, []);

    const legalTargets = useMemo(() => {
        if (!selected) return new Set<Square>();

        try {
            return new Set(
                chess.moves({ square: selected, verbose: true })
                    .map(move => move.to)
            );
        } catch {
            return new Set<Square>();
        }
    }, [selected, chess]);

    const squareStyles = useMemo(() => {
        const styles: Record<string, CSSProperties> = {};

        if (selected) {
            styles[selected] = { backgroundColor: "rgba(255, 196, 0, 0.5)" };
        }

        legalTargets.forEach(square => {
            styles[square] = chess.get(square)
                ? {
                    background: "radial-gradient(circle, "
                        + "rgba(20, 20, 20, 0.35) 18%, transparent 20%)"
                }
                : {
                    background: "radial-gradient(circle, "
                        + "rgba(20, 20, 20, 0.22) 20%, transparent 22%)"
                };
        });

        return styles;
    }, [selected, legalTargets, chess]);

    const topLine = lines[0];
    const bestMove = topLine?.moves[0];

    const arrows: Arrow[] = useMemo(() => {
        if (!bestMove) return [];

        const move = parseUciMove(bestMove.uci);
        return [[move.from, move.to, "#81b64c"]];
    }, [bestMove?.uci]);

    function handleDrop(from: Square, to: Square, piece: Piece) {
        setSelected(null);

        const moving = chess.get(from);
        if (!moving || moving.color !== chess.turn()) return false;

        if (isMovePromotion(getPieceType(piece), to)) {
            setHeldPromotion({ from, to });
            return false;
        }

        return addMove(from, to);
    }

    function handleSquareClick(square: Square, piece?: Piece) {
        if (selected && legalTargets.has(square)) {
            const moving = chess.get(selected);
            setSelected(null);

            if (moving && isMovePromotion(moving.type, square)) {
                setHeldPromotion({ from: selected, to: square });
                return;
            }

            addMove(selected, square);
            return;
        }

        if (piece && piece.charAt(0) === chess.turn()) {
            setSelected(square);
        } else {
            setSelected(null);
        }
    }

    function handlePromotionSelect(piece?: Piece) {
        if (!piece || !heldPromotion) return false;

        const moved = addMove(
            heldPromotion.from,
            heldPromotion.to,
            getPieceType(piece)
        );

        setHeldPromotion(null);
        return moved;
    }

    const evaluation = topLine?.evaluation;
    const share = evaluation ? evaluationShare(evaluation) : 0.5;
    const turn = chess.turn();

    const topIsWhite = flipped;
    const topName = topIsWhite ? whiteName : blackName;
    const bottomName = topIsWhite ? blackName : whiteName;
    const topTurn = topIsWhite ? turn === "w" : turn === "b";
    const bottomTurn = topIsWhite ? turn === "b" : turn === "w";

    const totalWidth = boardSize + 28;

    return (
        <div className="board-panel">
            <div className="board-measure" ref={measureRef}>
                <div className="player-bar" style={{ width: totalWidth }}>
                    <PlayerLabel
                        name={topName}
                        colour={topIsWhite ? "white" : "black"}
                        isTurn={topTurn}
                    />
                </div>

                <div className="board-row" style={{ width: totalWidth }}>
                    <EvalBar share={share} flipped={flipped} />

                    <div
                        className="board-box"
                        style={{ width: boardSize, height: boardSize }}
                    >
                        <Chessboard
                            position={fen}
                            boardWidth={boardSize}
                            boardOrientation={flipped ? "black" : "white"}
                            onPieceDrop={handleDrop}
                            onSquareClick={handleSquareClick}
                            onPromotionPieceSelect={handlePromotionSelect}
                            showPromotionDialog={!!heldPromotion}
                            promotionToSquare={heldPromotion?.to}
                            arePiecesDraggable
                            customSquareStyles={squareStyles}
                            customArrows={arrows}
                            customLightSquareStyle={{ backgroundColor: "#eeeed2" }}
                            customDarkSquareStyle={{ backgroundColor: "#6f9358" }}
                            customBoardStyle={{
                                borderRadius: "8px",
                                boxShadow: "0 14px 34px rgba(0, 0, 0, 0.45)"
                            }}
                            animationDuration={180}
                        />
                    </div>
                </div>

                <div className="player-bar bottom-row" style={{ width: totalWidth }}>
                    <span className="player-main">
                        <PlayerLabel
                            name={bottomName}
                            colour={topIsWhite ? "black" : "white"}
                            isTurn={bottomTurn}
                        />
                    </span>
                    {evaluation && (
                        <span className="eval-text">
                            {stringifyEvaluation(evaluation, true, 1)}
                        </span>
                    )}
                </div>

                <div className="nav-controls" style={{ width: totalWidth }}>
                    {NAV_BUTTONS.map(button => (
                        <button
                            key={button.target}
                            className="nav-btn"
                            onClick={() => step(button.target)}
                            disabled={button.usesPrev ? !hasPrev : !hasNext}
                            title={button.label}
                            aria-label={button.label}
                        >
                            {button.icon}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default BoardPanel;
