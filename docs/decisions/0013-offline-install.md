# 0013: The app works fully offline and installs on Android and iPhone

- Status: Built on branch `claude/saas-web-app-development-fe193e` (commit `0ea75cf`), waiting for the owner's review. Not tested on a phone.
- Date: 14 November 2026
- Source: owner's answer

## Context

`index.html` carries "add to home screen" meta tags, but there is no web app manifest and no
service worker. The app needs the network on every start to load its own files. The owner
confirmed this is unfinished work, not a choice.

## Decision

The app should be installable on Android and iPhone and open without internet. The owner
asked for this to be recorded, not built yet.

## Alternatives rejected

- Staying online-only.

## Why

Stated as a goal by the owner. No further reason recorded.

## What is missing

Listed in WEAKNESSES.md item 4: a manifest with icons, a service worker, a caching strategy
and an update flow.

## How it interacts with content updates (0012)

- A service worker that serves `collections/index.json` from its cache would hide every new
  content version. The index must be fetched from the network first, with the cache as the
  offline fallback.
- Once the app can start offline, `init()` must treat a failed index fetch as "no update
  today", which it already does (`src/store/useStore.ts:164`), and must not hang when a list
  download fails (WEAKNESSES.md item 3).
- Build 0012 first. Shipping a cache on top of a merge that ignores content fixes would add
  a second place where old content can stick.

## How it was built (17 November 2026)

- `public/manifest.webmanifest` with icons at 192 and 512 px (also used as maskable) and an
  `apple-touch-icon`. `start_url` and `scope` are relative, so they work under `/wortsprint/`.
- `src/sw.js` is the service worker. A build step in `vite.config.ts` copies it to
  `dist/sw.js` and fills in the files of that build: the page, scripts, styles and the Latin
  fonts, about 1 MB. No package was added.
- The page is fetched from the network first and from the cache when offline or after 3 s.
  Build files are served from the cache first.
- **0012 was not built first.** The reason for that order was a second place where old
  content could stick. The worker avoids it another way: requests for `collections/` never
  touch its cache. Lists stay in IndexedDB as before, and the index is always fetched from
  the network. Content updates therefore behave exactly as they did (WEAKNESSES.md item 1).
- A new worker waits until every tab is closed, so an update arrives on the next start.
- Settings shows "Install the app" when the browser offers an install prompt, and the two
  taps for Safari on iPhone.
- The worker is registered in production builds only. Try it with `npm run build` and
  `npm run preview`.
