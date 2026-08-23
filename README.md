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

`npm test` checks the React interface and verifies that the standalone build
does not depend on the `/mates/` path. `npm run test:data` checks the game
parser and five-move sequence window.

There are two production targets:

```bash
# prasannakotyal.com/mates/
npm run build

# mates.prasannakotyal.com
npm run build:subdomain
```

Both commands write the finished site to `dist/`.

## Recommended deployment

Deploy this repository as its own Cloudflare Pages project at
`mates.prasannakotyal.com`. Keep `prasannakotyal.com/mates/` as a redirect so
old links continue to work.

No second domain purchase is needed. `mates` is a subdomain of the existing
`prasannakotyal.com` domain.

For a Git-backed Pages project:

1. Create a public GitHub repository named `mates` and push this project.
2. Connect that repository to a new Cloudflare Pages project.
3. Set the build command to `npm run build:subdomain`.
4. Set the output directory to `dist` and the Node.js version to 22.
5. In the Pages project, add `mates.prasannakotyal.com` under Custom domains.
6. After the hostname is active, point the main site's Mates link at it and
   redirect `/mates/` to the subdomain.

Cloudflare can also host the project without GitHub:

```bash
npm run build:subdomain
npx wrangler pages deploy dist --project-name=mates
```

Cloudflare does not let a Direct Upload Pages project switch to Git integration
later. If the source will probably become public, start with Git integration.

- [Cloudflare Pages custom domains](https://developers.cloudflare.com/pages/configuration/custom-domains/)
- [Cloudflare Pages Direct Upload](https://developers.cloudflare.com/pages/get-started/direct-upload/)

## Refresh the game data

```bash
UV_CACHE_DIR=/tmp/mates-uv-cache uv run --with python-chess python scripts/build_mates.py
```

The builder fetches complete public histories for `yamaguru` and `pksike`.
See [`data/lichess/README.md`](data/lichess/README.md) for the two closed Lichess
profiles.
