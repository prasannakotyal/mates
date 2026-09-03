import type { BoardPiece, Mate, PieceColor } from "./mates";

const PIECE_VALUES = {
  pawn: 1,
  knight: 3,
  bishop: 3,
  rook: 5,
  queen: 9,
  king: 0,
} as const;

const CENTER_SQUARES = new Set(["d4", "d5", "e4", "e5"]);

export function evaluatePosition(pieces: BoardPiece[]): number {
  let score = 0;
  for (const piece of pieces) {
    const sign = piece.color === "white" ? 1 : -1;
    score += sign * PIECE_VALUES[piece.type];
    if (CENTER_SQUARES.has(piece.square)) score += sign * 0.12;
  }
  return Math.round(score * 100) / 100;
}

export type FrameMoveScore = Pick<
  NonNullable<import("./mates").MateFrame["move"]>,
  "san" | "color" | "check" | "mate"
>;

export function evaluateFrame(
  pieces: BoardPiece[],
  move: FrameMoveScore | null,
): number {
  if (move?.mate) return move.color === "white" ? 10 : -10;
  const base = evaluatePosition(pieces);
  if (move?.check) return Math.round((base + (move.color === "white" ? 0.35 : -0.35)) * 100) / 100;
  return base;
}

export function evalToScale(score: number): number {
  return Math.max(12, Math.min(88, 50 + 17 * score)) / 100;
}

export function formatEval(score: number): string {
  return `Eval ${score > 0 ? "+" : ""}${score.toFixed(1)}`;
}

export function parseClockSeconds(timeControl: string): number {
  const parsed = Number.parseInt(timeControl, 10);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 600;
}

export function formatClock(totalSeconds: number): string {
  const clamped = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  return `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
}

const MOVE_COST_SECONDS = 4;

export function clockForFrame(
  startSeconds: number,
  moverColors: PieceColor[],
  frameIndex: number,
): { white: number; black: number } {
  let white = startSeconds;
  let black = startSeconds;
  for (let i = 0; i < frameIndex && i < moverColors.length; i += 1) {
    if (moverColors[i] === "white") white = Math.max(0, white - MOVE_COST_SECONDS);
    else black = Math.max(0, black - MOVE_COST_SECONDS);
  }
  return { white, black };
}

export function moveLabel(frameIndex: number, san: string | undefined): string {
  if (frameIndex === 0 || !san) return "Start position";
  return san;
}

export function moveNumberLabel(mate: Mate, frameIndex: number): string {
  if (frameIndex === 0) return "Start position";
  const entry = mate.frames[frameIndex];
  const san = entry?.move?.san;
  if (!san) return "Start position";
  const mover = entry.move?.color ?? "white";
  const firstMover = mate.frames[1]?.move?.color ?? "white";
  const ply = frameIndex;
  const moveNo =
    firstMover === "white" ? mate.startMove + Math.floor((ply - 1) / 2) : mate.startMove + Math.floor(ply / 2);
  return mover === "white" ? `${moveNo}. ${san}` : `${moveNo}… ${san}`;
}
