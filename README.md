# MusicUnique

MusicUnique is a browser-based track discovery tool that answers a more useful question than “how many catalog rows exist?”:

**Does this feel like a hidden gem, or is it already everywhere?**

Enter a track title and optionally an artist. The app runs six targeted web-index queries through Google/Bing result pages (via the Jina Reader text gateway): exact title/artist, SoundCloud, Bandcamp, YouTube, and music communities. It also checks iTunes + MusicBrainz metadata. It then gives a human-readable rarity/discoverability verdict.

## Verdicts
- **Potential hidden gem** — very small discoverable web/catalog footprint.
- **Underrated find** — limited indexed footprint.
- **Has an audience** — some presence across sources.
- **Already known** — substantial discoverability.
- **Heavily exposed** — broad footprint across indexed sources.

The 0–100 score is a heuristic rarity estimate: higher means fewer observed public references. It is not a probability, a streaming count, a quality rating or an audio originality detector. Confidence and partial-source failures are shown separately.

## Signals used
- Distinct domains returned by web search.
- Number of indexed result links surfaced by the search gateway.
- iTunes search result count.
- MusicBrainz recording search count.
- Exact title/artist matches and catalog coverage.

Search results are sampled and vary by region, provider, indexing and time. Google/Bing pages may block the text gateway; when that happens the app marks missing sources rather than treating missing data as zero popularity. A small result sample is not enough to call a track rare: the UI returns an insufficient-evidence verdict instead of awarding a high rarity score. SoundCloud/Bandcamp/YouTube pages can contribute even when the track is absent from iTunes and MusicBrainz.

## Run locally
Serve this directory with any static web server. The app is static and requires no account or API key.

## Tests
Run `node --test` with Node.js 20+. Browser tests use Playwright Chromium.

## Limitations
MusicUnique does not play, download or fingerprint audio. It cannot determine melody similarity, originality, copyright status, actual streams, TikTok usage, playlist reach, listener sentiment or whether a song is objectively good. “Gem” is a discovery-style interpretation of public search footprint, not an objective music judgment.

MIT
