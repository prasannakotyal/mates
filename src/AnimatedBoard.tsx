import { useEffect, useMemo, useRef, useState } from "react";
import { Chessboard, type ChessboardOptions } from "react-chessboard";
import type { Mate, PieceColor } from "./mates";
import { barFill, formatClock, formatMaterial, materialBalance, moveLabel } from "./board";

type PlayerRowProps = {
  name: string;
  rating: number | null;
  color: PieceColor;
  clock?: number;
  toMove: boolean;
};

function PlayerRow({ name, rating, color, clock, toMove }: PlayerRowProps) {
  return (
    <div className="player">
      <i className={`chip chip--${color}`} aria-hidden="true" />
      <span className="player-name">{name}</span>
      {rating !== null && <span className="rating">{rating}</span>}
      {clock !== undefined && (
        <time className={toMove ? "clock clock--active" : "clock"} dateTime={`PT${clock}S`}>
          {formatClock(clock)}
        </time>
      )}
    </div>
  );
}

type AnimatedBoardProps = {
  mate: Mate;
  playing: boolean;
  title: string;
};

export function AnimatedBoard({ mate, playing, title }: AnimatedBoardProps) {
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

  const nextMover = mate.frames[frameIndex + 1]?.move?.color;
  const opponentColor = mate.orientation === "white" ? "black" : "white";
  const isMate = frameIndex === mate.frames.length - 1;

  const boardOptions = useMemo<ChessboardOptions>(() => {
    const squareStyles: ChessboardOptions["squareStyles"] = {};
    if (currentMove) {
      squareStyles[currentMove.from] = { background: "var(--board-from)" };
      squareStyles[currentMove.to] = {
        background: "var(--board-to)",
        boxShadow: isMate ? "inset 0 0 0 3px var(--accent)" : undefined,
      };
    }

    return {
      id: `mate-${mate.id}`,
      position: frame.fen,
      boardOrientation: mate.orientation,
      animationDurationInMs: 460,
      showAnimations: true,
      allowDragging: false,
      allowDrawingArrows: false,
      showNotation: false,
      squareStyles,
      lightSquareStyle: { backgroundColor: "var(--board-light)" },
      darkSquareStyle: { backgroundColor: "var(--board-dark)" },
    };
  }, [currentMove, frame.fen, isMate, mate.id, mate.orientation]);

  const localControlLabel = !playing
    ? `Sequence paused for ${mate.opponent}`
    : `${locallyPaused ? "Play" : "Pause"} sequence against ${mate.opponent}`;

  return (
    <div className={`board-stage${resetting ? " board-stage--resetting" : ""}`} ref={stageRef}>
      <div className="board-title">
        <span>{title}</span>
        <span>{mate.timeClass}</span>
      </div>
      <PlayerRow
        name={mate.opponent}
        rating={mate.opponentRating}
        color={opponentColor}
        clock={frame.clocks?.[opponentColor]}
        toMove={active && nextMover === opponentColor}
      />

      <div className="board-shell">
        <div
          className="board-viewport"
          role="img"
          aria-label={`Board position from the game against ${mate.opponent}`}
        >
          <div aria-hidden="true" inert>
            <Chessboard options={boardOptions} />
          </div>
          {isMate && <span className="mate-label">Checkmate</span>}
        </div>
        <div
          className={`balance balance--${mate.orientation}`}
          aria-hidden="true"
        >
          <span style={{ transform: `scaleY(${barFill(mate, frameIndex)})` }} />
        </div>
      </div>

      <PlayerRow
        name={mate.account}
        rating={mate.accountRating}
        color={mate.orientation}
        clock={frame.clocks?.[mate.orientation]}
        toMove={active && nextMover === mate.orientation}
      />
      <div className="move-row">
        <span>{moveLabel(mate, frameIndex)}</span>
        <span>{formatMaterial(materialBalance(frame.fen))}</span>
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
        <div className="sequence-progress" aria-hidden="true">
          {mate.frames.slice(1).map((_, index) => (
            <span className={index < frameIndex ? "step step--passed" : "step"} key={index} />
          ))}
        </div>
      </div>
    </div>
  );
}
