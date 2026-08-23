# Lichess PGN imports

The public bulk-export endpoint returns 404 for the closed `epictrash` and
`kotyalprasanna` profiles. To include those histories, place exports here as:

- `epictrash.pgn`
- `kotyalprasanna.pgn`

Then rebuild the archive with `npm run data`.
