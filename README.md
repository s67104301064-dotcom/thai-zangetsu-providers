# Thai Zangetsu Providers

A small Zangetsu repository containing an Anime-Waku catalogue adapter.

## Contents

- `index.json` — Zangetsu repository manifest.
- `providers/anime-waku.js` — Anime-Waku provider (`anime-waku`, Thai).

## Install

1. Create a GitHub repository and upload the contents of this folder.
2. In Zangetsu, open Settings → Sources/Providers → Add repository.
3. Paste the raw URL to this repository's `index.json`, for example:
   `https://raw.githubusercontent.com/USERNAME/REPOSITORY/main/index.json`
4. Install Anime-Waku from the repository list.

Replace `USERNAME/REPOSITORY` with your own GitHub account and repository name.

## Current status

This is an initial catalogue-only adapter (version `0.1.0`).

- Implements the Zangetsu JavaScript provider entry points.
- Attempts to read episode pages and episode links from public HTML.
- Search and homepage parsing are best-effort and need live validation.
- `getVideoSources()` intentionally returns an empty list. The supplied page
  shows JW Player and server selectors, but the actual playback endpoint and
  authorization to resolve it have not been established. No stream extraction,
  DRM bypass, or access-control circumvention is included.

The provider is not yet a verified full-playback source. Do not describe it as
ready for watching until catalogue parsing and an authorized playback route
have both been tested in Zangetsu.

## Update

When changing the provider, increment `version` in both `index.json` and
`providers/anime-waku.js`'s `getInfo()` result.
