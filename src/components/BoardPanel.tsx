import { CSSProperties, useEffect, useMemo, useRef, useState } from "react";
import { Chess } from "chess.js";
import { Chessboard } from "react-chessboard";
import { Arrow } from "react-chessboard/dist/chessboard/types";

import { parseUciMove } from "@core/chess";
import { findNodeById } from "@core/tree";
import { getBoardEvaluationDisplay } from "@/lib/evaluation";
import { useAppStore } from "@/store";
import type { StepTarget } from "@/store";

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
    rating,
    isTurn
}: {
    name: string;
    rating: number | null;
    isTurn: boolean;
}) {
    return (
        <>
            <span className="player-avatar" aria-hidden="true">
                {name.trim().charAt(0).toUpperCase() || "?"}
            </span>
            <span className="player-name">{name}</span>
            {rating != null && <span className="player-rating">({rating})</span>}
            {isTurn && <span className="turn-tag">am Zug</span>}
        </>
    );
}

const NAV_ICON_PATHS: Record<StepTarget, string> = {
    start: "M5 5h2.5v14H5z M19 5v14l-9-7z",
    prev: "M17 5v14l-9-7z",
    next: "M7 5v14l9-7z",
    end: "M16.5 5H19v14h-2.5z M5 5v14l9-7z"
};

const PLAY_ICON_PATH = "M8 5v14l11-7z";
const PAUSE_ICON_PATH = "M7 5h4v14H7z M13 5h4v14h-4z";
const PLAYBACK_INTERVAL_MS = 1000;

function NavButton({
    target,
    label,
    disabled,
    onClick
}: {
    target: StepTarget;
    label: string;
    disabled: boolean;
    onClick: () => void;
}) {
    return (
        <button
            className="nav-btn"
            onClick={onClick}
            disabled={disabled}
            title={label}
            aria-label={label}
        >
            <svg
                viewBox="0 0 24 24"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
            >
                <path d={NAV_ICON_PATHS[target]} />
            </svg>
        </button>
    );
}

function BoardPanel() {
    const root = useAppStore(state => state.root);
    const currentNodeId = useAppStore(state => state.currentNodeId);
    const flipped = useAppStore(state => state.flipped);
    const lines = useAppStore(state => state.realtimeLines);
    const lastEvaluation = useAppStore(state => state.lastEvaluation);
    const playing = useAppStore(state => state.playing);
    const analysing = useAppStore(state => state.analysing);
    const step = useAppStore(state => state.step);
    const togglePlayback = useAppStore(state => state.togglePlayback);
    const whiteName = useAppStore(state => state.whiteName);
    const blackName = useAppStore(state => state.blackName);
    const whiteRating = useAppStore(state => state.whiteRating);
    const blackRating = useAppStore(state => state.blackRating);
    const showEvalBar = useAppStore(state => state.settings.showEvalBar);
    const showBestArrow = useAppStore(state => state.settings.showBestArrow);

    const node = useMemo(
        () => findNodeById(root, currentNodeId),
        [root, currentNodeId]
    );

    const fen = node.state.fen;
    const chess = useMemo(() => new Chess(fen), [fen]);

    const hasPrev = Boolean(node.parent);
    const hasNext = node.children.length > 0;
    const hasAnyMove = root.children.length > 0;

    const [boardSize, setBoardSize] = useState(520);
    const measureRef = useRef<HTMLDivElement | null>(null);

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

    useEffect(() => {
        if (!playing) return;

        const timer = window.setInterval(() => {
            useAppStore.getState().advancePlayback();
        }, PLAYBACK_INTERVAL_MS);

        return () => window.clearInterval(timer);
    }, [playing]);

    const topLine = lines[0];
    const bestMove = topLine?.moves[0];

    const arrows: Arrow[] = useMemo(() => {
        if (!showBestArrow || !bestMove) return [];

        const move = parseUciMove(bestMove.uci);
        return [[move.from, move.to, "#81b64c"]];
    }, [bestMove?.uci, showBestArrow]);

    const lastMoveUci = node.state.move?.uci;
    const squareStyles = useMemo(() => {
        if (!lastMoveUci) return {};

        const move = parseUciMove(lastMoveUci);
        const highlight = "rgba(255, 238, 88, 0.4)";
        const styles: Record<string, CSSProperties> = {
            [move.from]: { backgroundColor: highlight },
            [move.to]: { backgroundColor: highlight }
        };
        return styles;
    }, [lastMoveUci]);

    const storedLine = node.state.engineLines[0];
    const storedEvaluation = storedLine?.moves.length
        ? storedLine.evaluation
        : undefined;
    const evaluationDisplay = getBoardEvaluationDisplay(
        chess,
        topLine?.evaluation,
        storedEvaluation,
        lastEvaluation
    );
    const turn = chess.turn();

    const topIsWhite = flipped;
    const topName = topIsWhite ? whiteName : blackName;
    const bottomName = topIsWhite ? blackName : whiteName;
    const topRating = topIsWhite ? whiteRating : blackRating;
    const bottomRating = topIsWhite ? blackRating : whiteRating;
    const topTurn = topIsWhite ? turn === "w" : turn === "b";
    const bottomTurn = topIsWhite ? turn === "b" : turn === "w";

    const totalWidth = boardSize + (showEvalBar ? 28 : 0);

    return (
        <div className="board-panel">
            <div className="board-measure" ref={measureRef}>
                <div className="player-bar" style={{ width: totalWidth }}>
                    <PlayerLabel
                        name={topName}
                        rating={topRating}
                        isTurn={topTurn}
                    />
                </div>

                <div className="board-row" style={{ width: totalWidth }}>
                    {showEvalBar && (
                        <EvalBar share={evaluationDisplay.share} flipped={flipped} />
                    )}

                    <div
                        className="board-box"
                        style={{ width: boardSize, height: boardSize }}
                    >
                        <Chessboard
                            position={fen}
                            boardWidth={boardSize}
                            boardOrientation={flipped ? "black" : "white"}
                            arePiecesDraggable={false}
                            customArrows={arrows}
                            customSquareStyles={squareStyles}
                            customLightSquareStyle={{ backgroundColor: "#ebecd0" }}
                            customDarkSquareStyle={{ backgroundColor: "#739552" }}
                            customBoardStyle={{
                                borderRadius: "4px",
                                boxShadow: "0 6px 18px rgba(0, 0, 0, 0.35)"
                            }}
                            animationDuration={180}
                        />
                    </div>
                </div>

                <div className="player-bar bottom-row" style={{ width: totalWidth }}>
                    <span className="player-main">
                        <PlayerLabel
                            name={bottomName}
                            rating={bottomRating}
                            isTurn={bottomTurn}
                        />
                    </span>
                    {showEvalBar && evaluationDisplay.label && (
                        <span className="eval-text">
                            {evaluationDisplay.label}
                        </span>
                    )}
                </div>

                <div className="nav-controls" style={{ width: totalWidth }}>
                    <NavButton
                        target="start"
                        label="Zum Anfang"
                        disabled={!hasPrev}
                        onClick={() => step("start")}
                    />
                    <NavButton
                        target="prev"
                        label="Zug zurück"
                        disabled={!hasPrev}
                        onClick={() => step("prev")}
                    />
                    <button
                        className={`nav-btn play-btn${playing ? " active" : ""}`}
                        onClick={togglePlayback}
                        disabled={!hasAnyMove || analysing}
                        title={
                            analysing
                                ? "Analyse läuft"
                                : playing ? "Pause" : "Abspielen"
                        }
                        aria-label={
                            analysing
                                ? "Analyse läuft"
                                : playing ? "Pause" : "Abspielen"
                        }
                    >
                        <svg
                            viewBox="0 0 24 24"
                            width="16"
                            height="16"
                            fill="currentColor"
                            aria-hidden="true"
                        >
                            <path d={playing ? PAUSE_ICON_PATH : PLAY_ICON_PATH} />
                        </svg>
                    </button>
                    <NavButton
                        target="next"
                        label="Zug vor"
                        disabled={!hasNext}
                        onClick={() => step("next")}
                    />
                    <NavButton
                        target="end"
                        label="Zum Ende"
                        disabled={!hasNext}
                        onClick={() => step("end")}
                    />
                </div>
            </div>
        </div>
    );
}

export default BoardPanel;
