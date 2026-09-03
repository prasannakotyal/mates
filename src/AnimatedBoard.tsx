import { useEffect, useMemo, useRef, useState } from "react";
import { Chessboard, type ChessboardOptions } from "react-chessboard";
import type { BoardPiece, Mate, PieceType } from "./mates";
import {
  clockForFrame,
  evaluateFrame,
  evalToScale,
  formatClock,
  formatEval,
  moveNumberLabel,
  parseClockSeconds,
} from "./matchSim";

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
  boardNumber?: string;
};

export function AnimatedBoard({ mate, playing, boardNumber }: AnimatedBoardProps) {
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

  const moverColors = useMemo(
    () => mate.frames.slice(1).map((entry) => entry.move?.color ?? "white"),
    [mate.frames],
  );
  const startSeconds = useMemo(() => parseClockSeconds(mate.timeControl), [mate.timeControl]);
  const clocks = clockForFrame(startSeconds, moverColors, frameIndex);
  const score = evaluateFrame(frame.pieces, currentMove);
  const scale = evalToScale(score);
  const moveText = moveNumberLabel(mate, frameIndex);
  const evalText = formatEval(score);
  const nextMover = frameIndex < moverColors.length ? moverColors[frameIndex] : null;
  const topIsBlack = mate.orientation === "white";
  const topName = mate.opponent;
  const bottomName = mate.account;
  const topClock = topIsBlack ? clocks.black : clocks.white;
  const bottomClock = topIsBlack ? clocks.white : clocks.black;
  const topActive = nextMover === (topIsBlack ? "black" : "white");
  const bottomActive = nextMover === (topIsBlack ? "white" : "black");
  const primaryMotif = mate.timeClass;

  const boardOptions = useMemo<ChessboardOptions>(() => {
    const squareStyles: ChessboardOptions["squareStyles"] = {};
    if (currentMove) {
      squareStyles[currentMove.from] = { background: "#ded8b8" };
      squareStyles[currentMove.to] = {
        background: "#e6d492",
        boxShadow: currentMove.mate ? "inset 0 0 0 3px rgb(0 0 0 / 45%)" : undefined,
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
      lightSquareStyle: { backgroundColor: "#d8d5c1" },
      darkSquareStyle: { backgroundColor: "#74806d" },
      boardStyle: { borderRadius: "8px" },
    };
  }, [currentMove, frame.pieces, mate.id, mate.orientation]);

  const localControlLabel = !playing
    ? `Sequence paused for ${mate.opponent}`
    : `${locallyPaused ? "Play" : "Pause"} sequence against ${mate.opponent}`;

  return (
    <div className={`board-stage${resetting ? " board-stage--resetting" : ""}`} ref={stageRef}>
      {boardNumber && (
        <div className="match-topline">
          <span>{boardNumber}</span>
          <span>{primaryMotif}</span>
        </div>
      )}
      <div className="agent-row agent-row-top">
        <span className="agent-identity">
          <i className={`agent-chip${topIsBlack ? " dark" : ""}`} aria-hidden="true" />
          {topName}
        </span>
        <time className={`clock${topActive && active ? " active" : ""}`} dateTime={`PT${topClock}S`}>{formatClock(topClock)}</time>
      </div>

      <div className="board-shell">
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
        <div className="eval-track" aria-hidden="true">
          <span className="eval-fill" style={{ transform: `scaleY(${scale})` }} />
        </div>
      </div>

      <div className="agent-row agent-row-bottom">
        <span className="agent-identity">
          <i className={`agent-chip${topIsBlack ? "" : " dark"}`} aria-hidden="true" />
          {bottomName}
        </span>
        <time className={`clock${bottomActive && active ? " active" : ""}`} dateTime={`PT${bottomClock}S`}>{formatClock(bottomClock)}</time>
      </div>
      <div className="match-foot">
        <span className="move-notation">{moveText}</span>
        <span className="eval-value">{evalText}</span>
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
