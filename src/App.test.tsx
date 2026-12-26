import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import App from "./App";

describe("mate archive", () => {
  it("opens as Prasanna's personal mate record", () => {
    render(<App />);

    expect(screen.getByRole("heading", { name: "My checkmates" })).toBeInTheDocument();
    expect(screen.getByText(/checkmates from my chess.com games on/i)).toBeInTheDocument();
    expect(screen.getByText(/last five moves by each side before checkmate/i)).toBeInTheDocument();
    expect(screen.getByRole("list", { name: /checkmate archive/i })).toBeInTheDocument();
    expect(screen.queryByText(/games checked/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/all killers/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/read the method/i)).not.toBeInTheDocument();
    expect(screen.queryByText(/selected finishes first/i)).not.toBeInTheDocument();
  });

  it("shares the main site's nav and theme", async () => {
    const user = userEvent.setup();
    render(<App />);
    const siteNav = within(screen.getByRole("navigation", { name: "Site" }));

    expect(siteNav.getByRole("link", { name: "home" })).toHaveAttribute("href", "https://prasannakotyal.com/");
    expect(siteNav.getByRole("link", { name: "blog" })).toHaveAttribute("href", "https://prasannakotyal.com/blog/");

    await user.click(screen.getByRole("button", { name: "Toggle dark mode" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(localStorage.getItem("theme")).toBe("dark");
    await user.click(screen.getByRole("button", { name: "Toggle dark mode" }));
    expect(localStorage.getItem("theme")).toBe("light");
  });

  it("filters by account and pattern", async () => {
    const user = userEvent.setup();
    render(<App />);
    const archive = within(screen.getByRole("list", { name: /checkmate archive/i }));

    await user.click(screen.getByRole("button", { name: "@yamaguru" }));
    expect(archive.getAllByText("yamaguru")).toHaveLength(12);
    expect(archive.queryByText("@pksike")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /all patterns/i }));
    await user.click(screen.getByRole("option", { name: "smothered mate" }));
    expect(archive.getAllByRole("listitem")).toHaveLength(1);
  });

  it("does not refilter while browsing patterns", async () => {
    const user = userEvent.setup();
    render(<App />);
    const archive = within(screen.getByRole("list", { name: /checkmate archive/i }));

    await user.click(screen.getByRole("button", { name: /all patterns/i }));
    expect(screen.getByRole("listbox", { name: /pattern/i })).toBeInTheDocument();
    await user.keyboard("{ArrowDown}{ArrowDown}");
    expect(archive.getAllByRole("listitem")).toHaveLength(12);
    expect(screen.getByRole("listbox", { name: /pattern/i })).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByRole("listbox", { name: /pattern/i })).not.toBeInTheDocument();
    expect(archive.getAllByRole("listitem")).toHaveLength(12);
  });

  it("does not turn the growing archive into a scoreboard", () => {
    render(<App />);

    expect(screen.getByRole("button", { name: "All" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "@yamaguru" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "@pksike" })).toBeInTheDocument();
    expect(screen.queryByText(/\d+ mates found/)).not.toBeInTheDocument();
  });

  it("loads the archive in bounded batches", async () => {
    const user = userEvent.setup();
    render(<App />);
    const archive = within(screen.getByRole("list", { name: /checkmate archive/i }));

    expect(archive.getAllByRole("listitem")).toHaveLength(12);
    await user.click(screen.getByRole("button", { name: "Load more" }));
    expect(archive.getAllByRole("listitem")).toHaveLength(24);
  });

  it("lets visitors pause all board loops", async () => {
    const user = userEvent.setup();
    render(<App />);

    await user.click(screen.getByRole("button", { name: /pause boards/i }));
    expect(screen.getByRole("button", { name: /play boards/i })).toBeInTheDocument();
    expect(screen.getAllByRole("button", { name: /sequence paused for/i })[0]).toBeDisabled();
  });

  it("gives every visible mate a clear sequence control", async () => {
    const user = userEvent.setup();
    render(<App />);

    const controls = screen.getAllByRole("button", { name: /pause sequence against/i });
    expect(controls).toHaveLength(12);
    expect(screen.getAllByText("Start position")).toHaveLength(12);

    await user.click(controls[0]);
    expect(screen.getByRole("button", { name: /play sequence against archangeliX/i })).toBeInTheDocument();
  });

  it("keeps decorative chess pieces out of the keyboard controls", () => {
    render(<App />);

    expect(screen.queryAllByRole("button", { name: "" })).toHaveLength(0);
  });

  it("shows plain handles with no redundant vs line", () => {
    render(<App />);
    const archive = within(screen.getByRole("list", { name: /checkmate archive/i }));
    const cards = archive.getAllByRole("listitem");

    expect(within(cards[0]).getByText("archangeliX")).toBeInTheDocument();
    expect(within(cards[0]).getByText("pksike")).toBeInTheDocument();
    for (const card of cards) {
      expect(within(card).queryByText(/vs /)).not.toBeInTheDocument();
      expect(within(card).queryByText(/@\w/)).not.toBeInTheDocument();
      expect(card.querySelector(".side-marker")).toBeNull();
    }
    expect(archive.queryByText(/queen sacrifice/i)).not.toBeInTheDocument();
  });
});
