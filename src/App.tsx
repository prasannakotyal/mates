import { useEffect, useMemo, useRef, useState } from "react";
import { AnimatedBoard } from "./AnimatedBoard";
import {
  accountFilters,
  mateData,
  motifFilters,
  type AccountFilter,
  type MotifFilter,
} from "./mates";

const PAGE_SIZE = 12;

function MotifMenu({ motif, onChoose }: { motif: MotifFilter; onChoose: (next: MotifFilter) => void }) {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    setActive(Math.max(0, motifFilters.indexOf(motif)));
    function onPointerDown(event: MouseEvent) {
      if (rootRef.current && !rootRef.current.contains(event.target as Node)) setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    return () => document.removeEventListener("mousedown", onPointerDown);
  }, [open, motif]);

  function commit(next: MotifFilter) {
    onChoose(next);
    setOpen(false);
  }

  function onMenuKeyDown(event: React.KeyboardEvent) {
    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActive((index) => (index + step + motifFilters.length) % motifFilters.length);
    } else if (event.key === "Enter" || event.key === " ") {
      if (open) {
        event.preventDefault();
        commit(motifFilters[active]);
      }
    } else if (event.key === "Escape") {
      setOpen(false);
    }
  }

  return (
    <div className="motif-filter" ref={rootRef}>
      <span id="pattern-label">Pattern</span>
      <div className="motif-menu">
        <button
          type="button"
          id="motif-button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-labelledby="pattern-label motif-button"
          onClick={() => setOpen((value) => !value)}
          onKeyDown={onMenuKeyDown}
        >
          {motif}
          <span aria-hidden="true">▾</span>
        </button>
        {open && (
          <ul role="listbox" aria-label="Pattern">
            {motifFilters.map((pattern, index) => (
              <li
                key={pattern}
                role="option"
                aria-selected={pattern === motif}
                data-active={index === active || undefined}
                onClick={() => commit(pattern)}
                onMouseEnter={() => setActive(index)}
              >
                {pattern}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

function formatDate(date: string) {
  return new Intl.DateTimeFormat("en", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function App() {
  const [account, setAccount] = useState<AccountFilter>("all");
  const [motif, setMotif] = useState<MotifFilter>("all patterns");
  const [playing, setPlaying] = useState(
    () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const filteredMates = useMemo(
    () =>
      mateData.mates.filter(
        (mate) =>
          (account === "all" || mate.account === account) &&
          (motif === "all patterns" || mate.motifs.includes(motif)),
      ),
    [account, motif],
  );
  const visibleMates = filteredMates.slice(0, visibleCount);

  function chooseAccount(next: AccountFilter) {
    setAccount(next);
    setVisibleCount(PAGE_SIZE);
  }

  function chooseMotif(next: MotifFilter) {
    setMotif(next);
    setVisibleCount(PAGE_SIZE);
  }

  return (
    <div className="site-shell">
      <a className="skip-link" href="#archive">Skip to the archive</a>

      <header className="site-header" id="top">
        <nav className="topbar" aria-label="Site">
          <a className="brand" href="https://prasannakotyal.com/">Prasanna Kotyal</a>
        </nav>

        <div className="archive-heading">
          <div>
            <p className="eyebrow">A personal record</p>
            <h1>My checkmates</h1>
          </div>
          <div className="archive-summary">
            <p>
              Checkmates from my Chess.com games on <strong>yamaguru</strong> and
              <strong> pksike</strong>. Each board replays the last five moves by each side
              before checkmate.
            </p>
          </div>
        </div>
      </header>

      <main className="archive-main" id="archive">
        <div className="control-deck">
          <nav className="account-filters" aria-label="Filter by account">
            {accountFilters.map((handle) => (
              <button
                type="button"
                key={handle}
                aria-pressed={account === handle}
                onClick={() => chooseAccount(handle)}
              >
                {handle === "all" ? "All" : `@${handle}`}
              </button>
            ))}
          </nav>

          <MotifMenu motif={motif} onChoose={chooseMotif} />

          <button
            className="motion-toggle"
            type="button"
            aria-pressed={!playing}
            onClick={() => setPlaying((value) => !value)}
          >
            <span aria-hidden="true">{playing ? "Ⅱ" : "▶"}</span>
            {playing ? "Pause boards" : "Play boards"}
          </button>
        </div>

        <ol className="mate-grid" aria-label="Checkmate archive">
          {visibleMates.map((mate) => {
            const rank = mateData.mates.indexOf(mate) + 1;
            return (
              <li key={mate.id}>
                <article className="mate-card">
                  <AnimatedBoard mate={mate} playing={playing} boardNumber={`Board ${String(rank).padStart(2, "0")}`} />
                  <footer className="card-footer">
                    <span>{formatDate(mate.date)}</span>
                    <a href={mate.url} target="_blank" rel="noreferrer">Open game <span aria-hidden="true">↗</span></a>
                  </footer>
                </article>
              </li>
            );
          })}
        </ol>

        {visibleCount < filteredMates.length && (
          <button className="load-more" type="button" onClick={() => setVisibleCount((count) => count + PAGE_SIZE)}>
            Load more
          </button>
        )}
      </main>

      <footer className="site-footer">
        <a href="https://prasannakotyal.com/">Prasanna Kotyal</a>
        <p>Games ending in checkmate only. Resignations and timeouts are excluded.</p>
        <a href="#top">Back to top</a>
      </footer>
    </div>
  );
}
