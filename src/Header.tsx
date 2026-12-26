import { useState } from "react";

const HOME = "https://prasannakotyal.com";

/** Same header and "theme" storage key as the main site, so the choice carries over. */
export function Header() {
  const [dark, setDark] = useState(() => document.documentElement.dataset.theme === "dark");

  function toggleTheme() {
    const theme = dark ? "light" : "dark";
    document.documentElement.dataset.theme = theme;
    setDark(!dark);
    try {
      localStorage.setItem("theme", theme);
    } catch {
      // Storage can be blocked. The toggle still works for this visit.
    }
  }

  return (
    <header className="masthead" id="top">
      <nav aria-label="Site">
        <a href={`${HOME}/`}>home</a>
        <a href={`${HOME}/blog/`}>blog</a>
      </nav>
      <a
        className="icon"
        href="https://github.com/prasannakotyal"
        aria-label="GitHub"
        target="_blank"
        rel="noopener noreferrer"
      >
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path d="M12 .5C5.37.5 0 5.78 0 12.29c0 5.2 3.44 9.6 8.21 11.16.6.11.82-.25.82-.56 0-.28-.01-1.02-.02-2-3.34.71-4.04-1.58-4.04-1.58-.55-1.36-1.34-1.73-1.34-1.73-1.09-.73.08-.71.08-.71 1.2.08 1.84 1.21 1.84 1.21 1.07 1.8 2.81 1.28 3.5.98.11-.76.42-1.28.76-1.57-2.67-.3-5.47-1.31-5.47-5.84 0-1.29.47-2.34 1.24-3.17-.13-.29-.54-1.49.12-3.11 0 0 1.01-.32 3.3 1.21a11.5 11.5 0 0 1 6 0c2.28-1.53 3.29-1.21 3.29-1.21.66 1.62.25 2.82.12 3.11.77.83 1.24 1.88 1.24 3.17 0 4.54-2.81 5.53-5.49 5.83.43.37.81 1.1.81 2.22 0 1.6-.01 2.9-.01 3.29 0 .31.21.68.83.56A12.02 12.02 0 0 0 24 12.29C24 5.78 18.63.5 12 .5z" />
        </svg>
      </a>
      <button className="icon" type="button" aria-label="Toggle dark mode" onClick={toggleTheme}>
        <svg viewBox="0 0 24 24" aria-hidden="true">
          <path
            d={
              dark
                ? "M12 17a5 5 0 1 1 0-10 5 5 0 0 1 0 10Zm0-2a3 3 0 1 0 0-6 3 3 0 0 0 0 6Zm-1-13h2v3h-2V2Zm0 17h2v3h-2v-3ZM2 11h3v2H2v-2Zm17 0h3v2h-3v-2ZM4.2 5.6l1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1Zm12.1 12.1 1.4-1.4 2.1 2.1-1.4 1.4-2.1-2.1Zm2.1-13.5 1.4 1.4-2.1 2.1-1.4-1.4 2.1-2.1ZM6.3 16.3l1.4 1.4-2.1 2.1-1.4-1.4 2.1-2.1Z"
                : "M21 13.2A8.6 8.6 0 0 1 10.8 3a1 1 0 0 0-1.3-1.2A10.2 10.2 0 1 0 22.2 14.5 1 1 0 0 0 21 13.2Zm-8.4 6.6a8.2 8.2 0 0 1-4.2-15.3 10.6 10.6 0 0 0 11.1 11.1 8.2 8.2 0 0 1-6.9 4.2Z"
            }
          />
        </svg>
      </button>
    </header>
  );
}
