import { describe, expect, it } from "vitest";
import { accountFilters, mates, motifFilters } from "./mates";

describe("generated mate data", () => {
  it("has unique games that each end in checkmate", () => {
    expect(new Set(mates.map((mate) => mate.id)).size).toBe(mates.length);
    for (const mate of mates) {
      const moves = mate.frames.slice(1).map((frame) => frame.move);
      expect(moves.length).toBeGreaterThanOrEqual(1);
      expect(moves.length).toBeLessThanOrEqual(10);
      expect(moves[0]?.color).toBe("white");
      expect(moves.at(-1)?.san).toMatch(/#$/);
      expect(moves.at(-1)?.color).toBe(mate.orientation);
    }
  });

  it("has games for every filter", () => {
    for (const account of accountFilters.slice(1)) {
      expect(mates.some((mate) => mate.account === account), account).toBe(true);
    }
    for (const motif of motifFilters.slice(1)) {
      expect(mates.some((mate) => mate.motifs.includes(motif)), motif).toBe(true);
    }
  });
});
