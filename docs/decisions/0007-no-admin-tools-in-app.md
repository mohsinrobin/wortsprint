# 0007: No import, editing or backup in the app

- Status: Built. Cleanup of the leftover code is pending.
- Dates: 3 November 2026 (removed from the interface), 14 November 2026 (delete the leftovers)
- Source: commit `4ce772d`, owner's answers

## Context

The MVP was a trainer for "your own vocabulary": learners could import word lists (text,
CSV, JSON), add, edit and delete words, rename and delete collections, and export or
restore a JSON backup.

## Decision

The app ships with four fixed lists. Learners cannot change vocabulary. Content is
maintained by the developer in `data/` and reaches learners through a release. The word
list inside a collection is read-only with search.

On 14 November 2026 the owner decided the code left behind is to be deleted, not kept for a
return.

## Alternatives rejected

- Keeping import for learners' own words.
- Keeping the unused code for a later admin screen.

## Why

Commit `4ce772d` states the aim as a "simpler user-facing app". The owner maintains the
content, so learners do not need the tools.

## What to delete

Listed with line references in WEAKNESSES.md item 9: the store actions for import, add,
edit, delete, rename, backup and restore; the CSV and JSON parsers; 52 unused interface
strings. The Bengali strings and templates are on the same list but need one confirmation
first (see 0003).

Keep `parseText`, `parseGerman`, `slugify`, `senses`, `splitTopLevel` and `expandOptional`
in `src/data/parse.ts`: the build script and the engine use them.

## Consequence worth keeping in mind

Because no learner can edit a word, a stored word never differs from the bundle on purpose.
That makes "the bundle wins" a safe rule for content updates (see 0012).
