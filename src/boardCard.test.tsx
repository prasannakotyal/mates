import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnimatedBoard } from "./AnimatedBoard";
import { mates } from "./mates";

const mate = mates.find((entry) => entry.id === "chesscom-143150646114")!;

describe("board card", () => {
  it("shows both players with their ratings and recorded clocks", () => {
    render(<AnimatedBoard mate={mate} playing={false} title="Board 01" />);
    for (const text of ["archangeliX", "1845", "01:22", "pksike", "1840", "02:22"]) {
      expect(screen.getByText(text)).toBeInTheDocument();
    }
  });

  it("leaves the clocks out for games without one", () => {
    const daily = { ...mate, frames: mate.frames.map((frame) => ({ ...frame, clocks: null })) };
    render(<AnimatedBoard mate={daily} playing={false} title="Board 01" />);
    expect(screen.queryByText(/^\d{2}:\d{2}$/)).not.toBeInTheDocument();
  });

  it("starts at the first position with the material count", () => {
    render(<AnimatedBoard mate={mate} playing={false} title="Board 01" />);
    expect(screen.getByText("Start position")).toBeInTheDocument();
    expect(screen.getByText("Material -4")).toBeInTheDocument();
  });
});
