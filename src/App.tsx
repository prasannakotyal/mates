import { useMemo, useState } from "react";
import { AnimatedBoard } from "./AnimatedBoard";
import {
  accountFilters,
  mateData,
  motifFilters,
  type AccountFilter,
  type MotifFilter,
} from "./mates";

const PAGE_SIZE = 12;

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
          <span className="current-page">Mates</span>
          <a className="home-link" href="https://prasannakotyal.com/">Back home</a>
        </nav>

        <div className="archive-heading">
          <div>
            <p className="eyebrow">A personal record</p>
            <h1>My checkmates</h1>
          </div>
          <div className="archive-summary">
            <p>
              {mateData.mateCount} checkmates from my Chess.com games, collected across
              <strong> yamaguru</strong> and <strong>pksike</strong>. Each board replays the
              last five moves by each side before checkmate.
            </p>
            <p className="account-summary">
              yamaguru {mateData.accounts.yamaguru} <span aria-hidden="true">·</span> pksike {mateData.accounts.pksike}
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
                {handle === "all" ? `All ${mateData.mateCount}` : `@${handle} ${mateData.accounts[handle]}`}
              </button>
            ))}
          </nav>

          <label className="motif-filter">
            <span>Pattern</span>
            <select aria-label="Pattern" value={motif} onChange={(event) => chooseMotif(event.target.value as MotifFilter)}>
              {motifFilters.map((pattern) => <option key={pattern}>{pattern}</option>)}
            </select>
          </label>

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

        <div className="result-line" aria-live="polite">
          <span>{filteredMates.length} mates found</span>
        </div>

        <ol className="mate-grid" aria-label="Checkmate archive">
          {visibleMates.map((mate) => {
            const rank = mateData.mates.indexOf(mate) + 1;
            return (
              <li key={mate.id}>
                <article className="mate-card">
                  <div className="card-index">
                    <span>#{String(rank).padStart(3, "0")}</span>
                    <span>@{mate.account}</span>
                  </div>
                  <AnimatedBoard mate={mate} playing={playing} />
                  <div className="card-copy">
                    <h3>vs {mate.opponent}</h3>
                    <p className="player-side">
                      <span className={`side-marker side-marker--${mate.orientation}`} aria-hidden="true" />
                      Played as {mate.orientation === "white" ? "White" : "Black"}
                    </p>
                  </div>
                  <footer className="card-footer">
                    <span>{formatDate(mate.date)} · {mate.timeClass}</span>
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
