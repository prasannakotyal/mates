# Mates

Mates is Prasanna Kotyal's personal checkmate archive. It replays the last five
moves by each side before checkmate across the Chess.com accounts `yamaguru`
and `pksike`.

The app is static. It does not need a database, server, login, or private API
key.

## Run it locally

```bash
npm install
npm run open
```

Open the app through Vite. Opening `index.html` directly with a `file://` URL
will not run the TypeScript application.

## Test and build

```bash
npm test
npm run test:data
npm run build
```

`npm test` checks the React interface and verifies that the production
build works at both of its addresses. `npm run test:data` checks the game
parser and five-move sequence window.

## Deployment

Pushing to `main` deploys to the Cloudflare Pages project `mates`, which runs
`npm run build:subdomain` and serves `dist/`.

The public address is `https://prasannakotyal.com/checkmates/`. A Pages
Function in the main site's repository
(`functions/checkmates/[[path]].js`) serves this project's files there.
`https://mates.prasannakotyal.com/` still works too. The build uses relative
asset paths so that it runs at both addresses.

## Refresh the game data

```bash
UV_CACHE_DIR=/tmp/mates-uv-cache uv run --with python-chess python scripts/build_mates.py
```

The builder fetches complete public histories for `yamaguru` and `pksike`.
See [`data/lichess/README.md`](data/lichess/README.md) for the two closed Lichess
profiles.
