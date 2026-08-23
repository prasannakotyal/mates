import { useEffect, useMemo, useRef, useState } from "react";
import { Chessboard, type ChessboardOptions } from "react-chessboard";
import type { BoardPiece, Mate, PieceType } from "./mates";

const fenPieces: Record<PieceType, string> = {
  pawn: "p",
  knight: "n",
  bishop: "b",
  rook: "r",
  queen: "q",
  king: "k",
};

function positionFen(pieces: BoardPiece[]) {
  const occupied = new Map(
    pieces.map((piece) => [
      piece.square,
      piece.color === "white" ? fenPieces[piece.type].toUpperCase() : fenPieces[piece.type],
    ]),
  );

  return Array.from({ length: 8 }, (_, rankIndex) => {
    const rank = 8 - rankIndex;
    let empty = 0;
    let row = "";

    for (const file of "abcdefgh") {
      const piece = occupied.get(`${file}${rank}`);
      if (!piece) {
        empty += 1;
        continue;
      }
      if (empty) row += empty;
      row += piece;
      empty = 0;
    }

    return `${row}${empty || ""}`;
  }).join("/");
}

type AnimatedBoardProps = {
  mate: Mate;
  playing: boolean;
};

export function AnimatedBoard({ mate, playing }: AnimatedBoardProps) {
  const [frameIndex, setFrameIndex] = useState(0);
  const [locallyPaused, setLocallyPaused] = useState(false);
  const [visible, setVisible] = useState(true);
  const [resetting, setResetting] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);
  const active = playing && !locallyPaused && visible;
  const frame = mate.frames[frameIndex];
  const currentMove = frame.move;

  useEffect(() => {
    setFrameIndex(0);
    setLocallyPaused(false);
    setResetting(false);
  }, [mate.id]);

  useEffect(() => {
    if (!stageRef.current || !("IntersectionObserver" in window)) return;
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.isIntersecting),
      { rootMargin: "160px" },
    );
    observer.observe(stageRef.current);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!active) return;

    if (resetting) {
      const resetTimer = window.setTimeout(() => setFrameIndex(0), 180);
      const revealTimer = window.setTimeout(() => setResetting(false), 260);
      return () => {
        window.clearTimeout(resetTimer);
        window.clearTimeout(revealTimer);
      };
    }

    const lastFrame = frameIndex === mate.frames.length - 1;
    const delay = lastFrame ? 1500 : frameIndex === 0 ? 900 : 760;
    const timeout = window.setTimeout(() => {
      if (lastFrame) {
        setResetting(true);
        return;
      }
      setFrameIndex((index) => index + 1);
    }, delay);
    return () => window.clearTimeout(timeout);
  }, [active, frameIndex, mate.frames.length, resetting]);

  const boardOptions = useMemo<ChessboardOptions>(() => {
    const squareStyles: ChessboardOptions["squareStyles"] = {};
    if (currentMove) {
      squareStyles[currentMove.from] = { background: "rgb(0 0 0 / 10%)" };
      squareStyles[currentMove.to] = {
        background: currentMove.mate ? "rgb(0 0 0 / 28%)" : "rgb(0 0 0 / 16%)",
        boxShadow: currentMove.mate ? "inset 0 0 0 3px #000" : undefined,
      };
    }

    return {
      id: `mate-${mate.id}`,
      position: positionFen(frame.pieces),
      boardOrientation: mate.orientation,
      animationDurationInMs: 460,
      showAnimations: true,
      allowDragging: false,
      allowDrawingArrows: false,
      showNotation: false,
      squareStyles,
      lightSquareStyle: { backgroundColor: "#eeeeec" },
      darkSquareStyle: { backgroundColor: "#777777" },
      boardStyle: { borderRadius: 0 },
    };
  }, [currentMove, frame.pieces, mate.id, mate.orientation]);

  const localControlLabel = !playing
    ? `Sequence paused for ${mate.opponent}`
    : `${locallyPaused ? "Play" : "Pause"} sequence against ${mate.opponent}`;
  const progress = frameIndex === 0
    ? `Ready · ${mate.notation.length} moves`
    : `Move ${frameIndex} of ${mate.notation.length} · ${currentMove?.san}`;

  return (
    <div className={`board-stage${resetting ? " board-stage--resetting" : ""}`} ref={stageRef}>
      <div
        className={`board-viewport${currentMove?.mate ? " board-viewport--mate" : ""}`}
        role="img"
        aria-label={`Board position from the game against ${mate.opponent}`}
      >
        <div className="board-render" aria-hidden="true" inert>
          <Chessboard options={boardOptions} />
        </div>
        {currentMove?.mate && <span className="mate-label">Checkmate</span>}
      </div>

      <div className="sequence-control">
        <button
          type="button"
          aria-label={localControlLabel}
          aria-pressed={locallyPaused}
          disabled={!playing}
          onClick={() => setLocallyPaused((value) => !value)}
        >
          <span aria-hidden="true">{locallyPaused && playing ? "▶" : "Ⅱ"}</span>
        </button>
        <p>{progress}</p>
        <div className="sequence-progress" aria-hidden="true">
          {mate.notation.map((san, index) => (
            <span
              className={index < frameIndex ? "sequence-step sequence-step--passed" : "sequence-step"}
              key={`${san}-${index}`}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
