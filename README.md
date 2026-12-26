# Checkmates

The site at https://prasannakotyal.com/checkmates/. It is Prasanna Kotyal's personal checkmate archive. It replays the last five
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
npm test            # interface tests, then a check of the production build
npm run test:data   # game parser
npm run build       # writes dist/
```

## Deployment

Pushing to `main` deploys to the Cloudflare Pages project `mates`. The main
site's repository serves that project at `/checkmates/` through
`functions/checkmates/[[path]].js`.

Colors, fonts, and the header are copied from the main site. Both sites store
the light or dark choice under the same `theme` key.

## Refresh the game data

```bash
npm run data
```

The builder fetches complete public histories for `yamaguru` and `pksike`.
See [`data/lichess/README.md`](data/lichess/README.md) for the two closed Lichess
profiles.
