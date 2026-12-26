import { describe, expect, it } from "vitest";
import { barFill, formatClock, formatMaterial, materialBalance, moveLabel } from "./board";
import { mates } from "./mates";

const mate = mates.find((entry) => entry.id === "chesscom-143150646114")!;

describe("board details", () => {
  it("counts material from White's side", () => {
    expect(materialBalance("4k3/pp6/8/8/8/8/8/3QK3")).toBe(7);
    expect(formatMaterial(7)).toBe("Material +7");
    expect(formatMaterial(-2)).toBe("Material -2");
    expect(formatMaterial(0)).toBe("Material 0");
  });

  it("fills the bar for the side that mates", () => {
    expect(barFill(mate, mate.frames.length - 1)).toBe(1);
    const blackWin = mates.find((entry) => entry.orientation === "black")!;
    expect(barFill(blackWin, blackWin.frames.length - 1)).toBe(0);
    for (const index of mate.frames.keys()) {
      expect(barFill(mate, index)).toBeGreaterThanOrEqual(0);
      expect(barFill(mate, index)).toBeLessThanOrEqual(1);
    }
  });

  it("formats clocks", () => {
    expect(formatClock(600)).toBe("10:00");
    expect(formatClock(187)).toBe("03:07");
  });

  it("numbers moves from the start of the game", () => {
    expect(moveLabel(mate, 0)).toBe("Start position");
    expect(moveLabel(mate, 1)).toBe("28. Qxf4");
    expect(moveLabel(mate, 2)).toBe("28… Qxa3");
    expect(moveLabel(mate, 9)).toBe("32. Rxf8#");
  });
});
