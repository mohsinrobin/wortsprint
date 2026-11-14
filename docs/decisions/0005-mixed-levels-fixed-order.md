# 0005: 20-word levels that mix word types in one fixed order

- Status: Built. One part is decided but not built (see below).
- Dates: 1 November 2026; addition 14 November 2026
- Source: owner's answers

## Context

The source lists in `data/raw/` are grouped by part of speech and sorted alphabetically.
Cutting levels straight from the file would give twenty nouns starting with A, then twenty
more.

## Decision

- Each list is cut into levels of 20 words.
- Every level mixes nouns, verbs, adjectives and adverbs in proportion to the list.
- The order is produced once by a seeded shuffle, so it is the same for every learner and
  on every rebuild.
- The four lists are A1, A2, B1 and "Extra". Extra means everything beyond B1. The owner
  chose that name instead of B2 or C1 and is open to a better one.

## Alternatives rejected

- File order (alphabetical within one word type).

## Why

No reason specific to this choice was recorded. It was part of the same set of answers as
0002 and 0004, whose stated aim was recall trained hard and close to real life.

## Decided, not built (14 November 2026)

Adding a new word must not move existing words to a different level. Today it does: the
shuffle runs over the whole list, so one new line changes every position
(`scripts/build-data.mjs:75`). See 0012 and WEAKNESSES.md item 1.

## How to apply

- The list id `extra` is permanent. It is part of every word id, of the saved data keys and
  of `src/data/challenges.json`. Only the display name may change.
- A changed display name does not reach existing installs today (WEAKNESSES.md item 1).

## In the code

`scripts/build-data.mjs:36` (interleave), `:75` (seeded shuffle), `src/engine/levels.ts:32`
(`buildLevels`), `LEVEL_SIZE = 20`.
