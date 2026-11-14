# 0013: The app works fully offline and installs on Android and iPhone

- Status: Decided, not built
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
