# MusicUnique

A browser-based music catalog explorer. Search a track title and optionally an artist to inspect exact matches across public metadata catalogs.

## What it does
- Searches the iTunes Search API and MusicBrainz recording database.
- Normalizes accents, punctuation and whitespace before matching.
- Deduplicates the same title/artist result across providers.
- Shows available releases, years, genres, artwork and source links.
- Displays a transparent **catalog-footprint index** only when exact matches exist and at least one catalog responds.
- Labels partial provider failures instead of treating them as zero matches.
- Provides Google, Bing and MusicBrainz discovery links.
- No API key, account or backend required.

## Run locally
Open `index.html` or serve this directory with any static web server. The catalog matching logic is in `music-engine.js`.

## Tests
Run `node --test` with Node.js 20+.

## Important limitations
The index is a rough estimate derived from the number of distinct title/artist matches and catalog releases returned by the queried providers. It is not a measure of audio originality, melody similarity, copyright risk, quality or streaming popularity. Metadata coverage varies; browser CORS, provider rate limits and outages can produce partial results. The app does not download or fingerprint audio and does not scrape Google or Bing result pages.

MIT
