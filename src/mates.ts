import rawMateData from "./data/mates.json";

export type PieceColor = "white" | "black";
export type PieceType = "pawn" | "knight" | "bishop" | "rook" | "queen" | "king";

export type BoardPiece = {
  id: string;
  color: PieceColor;
  type: PieceType;
  square: string;
};

export type MateMove = {
  uci: string;
  san: string;
  from: string;
  to: string;
  color: PieceColor;
  piece: PieceType;
  capture: number;
  check: boolean;
  mate: boolean;
};

export type MateFrame = {
  pieces: BoardPiece[];
  move: MateMove | null;
};

export type Mate = {
  id: string;
  platform: "Chess.com" | "Lichess";
  account: string;
  url: string;
  date: string;
  timeClass: string;
  timeControl: string;
  orientation: PieceColor;
  opponent: string;
  accountRating: number | null;
  opponentRating: number | null;
  moveCount: number;
  startMove: number;
  materialBefore: number;
  checkingMoves: number;
  matingPiece: PieceType;
  motifs: string[];
  notation: string[];
  frames: MateFrame[];
};

export type MateData = {
  generatedAt: string;
  sourceGames: number;
  mateCount: number;
  accounts: Record<string, number>;
  ranking: string[];
  mates: Mate[];
};

export const mateData = rawMateData as MateData;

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
