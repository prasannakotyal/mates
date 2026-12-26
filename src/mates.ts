import rawMates from "./data/mates.json";

export type PieceColor = "white" | "black";

export type MateMove = {
  san: string;
  from: string;
  to: string;
  color: PieceColor;
};

export type MateFrame = {
  /** Piece placement only, the first field of a FEN string. */
  fen: string;
  /** The move that led to this position. Null for the first frame. */
  move: MateMove | null;
  /** Seconds left, from the game record. Null when the game had no clock. */
  clocks: Record<PieceColor, number> | null;
};

export type Mate = {
  id: string;
  account: string;
  url: string;
  date: string;
  timeClass: string;
  orientation: PieceColor;
  opponent: string;
  accountRating: number | null;
  opponentRating: number | null;
  startMove: number;
  motifs: string[];
  frames: MateFrame[];
};

export const mates = rawMates as Mate[];

export const accountFilters = ["all", "yamaguru", "pksike"] as const;
export type AccountFilter = (typeof accountFilters)[number];

export const motifFilters = [
  "all patterns",
  "queen sacrifice",
  "smothered mate",
  "mate from behind",
  "pawn mate",
  "knight mate",
] as const;
export type MotifFilter = (typeof motifFilters)[number];
