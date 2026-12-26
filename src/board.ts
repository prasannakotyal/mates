import type { Mate } from "./mates";

const PIECE_VALUES: Record<string, number> = { p: 1, n: 3, b: 3, r: 5, q: 9 };

/** Material balance from White's side: positive when White has more. */
export function materialBalance(fen: string): number {
  let balance = 0;
  for (const piece of fen) {
    const value = PIECE_VALUES[piece.toLowerCase()] ?? 0;
    balance += piece === piece.toLowerCase() ? -value : value;
  }
  return balance;
}

/** White's share of the bar, from 0 to 1. The side that mates fills it. */
export function barFill(mate: Mate, frameIndex: number): number {
  if (frameIndex === mate.frames.length - 1) return mate.orientation === "white" ? 1 : 0;
  const balance = materialBalance(mate.frames[frameIndex].fen);
  return Math.max(10, Math.min(90, 50 + 4 * balance)) / 100;
}

export function formatMaterial(balance: number): string {
  return `Material ${balance > 0 ? "+" : ""}${balance}`;
}

export function formatClock(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  return `${String(minutes).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;
}

/** "28. Qxf4" for White, "28… Qxa3" for Black. */
export function moveLabel(mate: Mate, frameIndex: number): string {
  const move = mate.frames[frameIndex].move;
  if (!move) return "Start position";
  // Every sequence starts with White to move.
  const number = mate.startMove + Math.floor((frameIndex - 1) / 2);
  return `${number}${move.color === "white" ? "." : "…"} ${move.san}`;
}
