import { describe, expect, it } from "vitest";
import {
  clockForFrame,
  evaluateFrame,
  evaluatePosition,
  evalToScale,
  formatClock,
  formatEval,
  moveLabel,
  moveNumberLabel,
  parseClockSeconds,
} from "./matchSim";
import type { BoardPiece } from "./mates";
import { mateData } from "./mates";

describe("match simulation meta", () => {
  it("evaluates material from White perspective", () => {
    const pieces: BoardPiece[] = [
      { id: "wQ", color: "white", type: "queen", square: "d1" },
      { id: "bP1", color: "black", type: "pawn", square: "a7" },
      { id: "bP2", color: "black", type: "pawn", square: "b7" },
      { id: "wK", color: "white", type: "king", square: "e1" },
      { id: "bK", color: "black", type: "king", square: "e8" },
    ];
    expect(evaluatePosition(pieces)).toBeCloseTo(7, 5);
  });

  it("maps neutral eval to half fill", () => {
    expect(evalToScale(0)).toBeCloseTo(0.5, 5);
  });

  it("maps eval to bar fill like the reference site", () => {
    expect(evalToScale(0.2)).toBeCloseTo(0.534, 5);
    expect(evalToScale(1)).toBeCloseTo(0.67, 5);
    expect(evalToScale(-1)).toBeCloseTo(0.33, 5);
    expect(evalToScale(10)).toBeCloseTo(0.88, 5);
    expect(evalToScale(-10)).toBeCloseTo(0.12, 5);
  });

  it("formats eval text with a plus sign like the reference site", () => {
    expect(formatEval(0.2)).toBe("Eval +0.2");
    expect(formatEval(-0.16)).toBe("Eval -0.2");
    expect(formatEval(0)).toBe("Eval 0.0");
  });

  it("parses chess.com time controls with 10:00 fallback", () => {
    expect(parseClockSeconds("180")).toBe(180);
    expect(parseClockSeconds("600")).toBe(600);
    expect(parseClockSeconds("blitz")).toBe(600);
  });

  it("formats clocks like the reference site", () => {
    expect(formatClock(600)).toBe("10:00");
    expect(formatClock(187)).toBe("03:07");
  });

  it("ticks mover clocks down as frames advance", () => {
    const whiteFirst = clockForFrame(600, ["white", "black", "white"], 1);
    expect(whiteFirst.white).toBe(596);
    expect(whiteFirst.black).toBe(600);
    const afterTwo = clockForFrame(600, ["white", "black", "white"], 2);
    expect(afterTwo.white).toBe(596);
    expect(afterTwo.black).toBe(596);
  });

  it("labels the opening frame as start position", () => {
    expect(moveLabel(0, "Qxf4")).toBe("Start position");
    expect(moveLabel(3, "Qxf4")).toBe("Qxf4");
  });

  it("numbers moves from the game start like 7. Qb3", () => {
    const mate = mateData.mates[0];
    expect(moveNumberLabel(mate, 0)).toBe("Start position");
    expect(moveNumberLabel(mate, 1)).toBe("28. Qxf4");
    expect(moveNumberLabel(mate, 2)).toBe("28… Qxa3");
    expect(moveNumberLabel(mate, 9)).toBe("32. Rxf8#");
  });

  it("adjusts the true board eval for check and mate", () => {
    const pieces: BoardPiece[] = [
      { id: "wQ", color: "white", type: "queen", square: "d1" },
      { id: "bP1", color: "black", type: "pawn", square: "a7" },
      { id: "bP2", color: "black", type: "pawn", square: "b7" },
      { id: "wK", color: "white", type: "king", square: "e1" },
      { id: "bK", color: "black", type: "king", square: "e8" },
    ];
    expect(evaluateFrame(pieces, null)).toBeCloseTo(7, 5);
    expect(
      evaluateFrame(pieces, {
        san: "Qe6+",
        color: "white",
        check: true,
        mate: false,
      }),
    ).toBeCloseTo(7.35, 5);
    expect(
      evaluateFrame(pieces, {
        san: "Qxa3",
        color: "black",
        check: true,
        mate: false,
      }),
    ).toBeCloseTo(6.65, 5);
    expect(
      evaluateFrame(pieces, { san: "Rxf8#", color: "white", check: true, mate: true }),
    ).toBe(10);
    expect(
      evaluateFrame(pieces, { san: "Re1#", color: "black", check: true, mate: true }),
    ).toBe(-10);
  });
});
