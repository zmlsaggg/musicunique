# MusicUnique
A browser-based track discovery and metadata-rarity explorer. Search by track title and optionally artist without an API key.

- iTunes Search API and MusicBrainz recording search.
- Google and Bing shortcuts for broader web discovery.
- Artist, release, year and genre metadata where available.
- Transparent 0–100 discovery rarity index based on catalog footprint.
- Responsive static frontend; no backend or secrets required.

Open `index.html` or serve this directory using any static web server.

**Limitations:** The score estimates visibility of a title/artist combination in the catalogs queried. It is not a measure of audio originality, melody similarity, copyright risk, quality or streaming popularity. This MVP does not download audio, fingerprint recordings or scrape Google's result pages. Catalog APIs may be rate-limited or blocked by browser CORS policy; failures are not counted as zero matches.

MIT
