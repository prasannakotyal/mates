import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { AnimatedBoard } from "./AnimatedBoard";
import { mateData } from "./mates";

const firstMate = mateData.mates[0];

describe("match-sim board card", () => {
  it("shows both clocks like the reference site", () => {
    render(<AnimatedBoard mate={firstMate} playing={false} />);
    const clocks = screen.getAllByText(/^\d{2}:\d{2}$/);
    expect(clocks).toHaveLength(2);
  });

  it("shows start position and eval in the foot", () => {
    render(<AnimatedBoard mate={firstMate} playing={false} />);
    expect(screen.getByText("Start position")).toBeInTheDocument();
    expect(screen.getByText(/^Eval [+-]?\d+\.\d$/)).toBeInTheDocument();
  });

  it("keeps move text out of the sequence control", () => {
    const { container } = render(<AnimatedBoard mate={firstMate} playing={false} />);
    expect(container.querySelector(".sequence-control p")).toBeNull();
  });

  it("uses numbered moves like 7. Qb3 instead of Move x of y", () => {
    render(<AnimatedBoard mate={firstMate} playing={false} />);
    expect(screen.queryByText(/Move \d+ of \d+/)).not.toBeInTheDocument();
    expect(screen.queryByText(/Ready · \d+ moves/i)).not.toBeInTheDocument();
  });

  it("shows plain handles with no @ prefix", () => {
    render(<AnimatedBoard mate={firstMate} playing={false} />);
    expect(screen.getByText("pksike")).toBeInTheDocument();
    expect(screen.queryByText("@pksike")).not.toBeInTheDocument();
  });
  it("renders the vertical eval bar", () => {
    const { container } = render(<AnimatedBoard mate={firstMate} playing={false} />);
    const fill = container.querySelector(".eval-fill") as HTMLElement;
    expect(fill).not.toBeNull();
    expect(fill.style.transform).toMatch(/scaleY\(0\.\d+\)/);
  });
});
