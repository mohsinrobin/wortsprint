# 0004: Three hand-written situations for every bundled word

- Status: Built
- Date: 1 November 2026; authorship confirmed 14 November 2026
- Source: owner's answers

## Context

The "Situations" stage shows a short real-life scene and asks for the German word that
fits. The scenes could come from templates ("You need the word for '…'") or be written one
by one.

## Decision

Every bundled word has exactly three situations in English, written individually. Claude
Opus 5.5 wrote all 17,685 of them in chunks of 400 words. Templates
(`src/engine/situations.ts`) are a fallback for a word that has none.

## Alternatives rejected

- Templates for all words. They only restate the meaning and do not train recall from
  context.

## Why

The owner wants recall trained close to real life and accepted a much longer build for the
quality.

## Rules that exist today

Only what `scripts/check-situations.mjs` enforces:

- exactly 3 per word,
- 15 to 260 characters each,
- the German answer (any listed form of at least 3 letters) must not appear in the text.

No fuller written rule set exists. The owner reports that some situations are hard to
understand and allows them to be polished (WEAKNESSES.md item 10). When that pass happens,
write the rules it uses into this file.

## In the code

`data/situations/<chunk>-p<n>.json` (id to three strings), merged by `scripts/build-data.mjs:80`,
rotated per attempt by `pickSituation` in `src/engine/situations.ts:72`.
