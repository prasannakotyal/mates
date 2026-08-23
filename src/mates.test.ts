import { describe, expect, it } from "vitest";
import { mateData } from "./mates";

describe("generated mate data", () => {
  it("contains unique, complete checkmate tapes", () => {
    expect(mateData.mates).toHaveLength(mateData.mateCount);
    expect(new Set(mateData.mates.map((mate) => mate.id)).size).toBe(mateData.mateCount);

    for (const mate of mateData.mates) {
      expect(mate.frames).toHaveLength(mate.notation.length + 1);
      expect(mate.frames.at(-1)?.move?.mate).toBe(true);
      expect(mate.notation.at(-1)).toMatch(/#$/);
      expect(mate.notation.length).toBeGreaterThanOrEqual(1);
      expect(mate.notation.length).toBeLessThanOrEqual(10);
    }
  });

  it("reconciles the per-account totals", () => {
    const total = Object.values(mateData.accounts).reduce((sum, count) => sum + count, 0);
    expect(total).toBe(mateData.mateCount);
    expect(mateData.accounts.yamaguru).toBe(246);
    expect(mateData.accounts.pksike).toBe(221);
  });
});
