# 0012: Content fixes reach existing installs without losing progress or moving words

- Status: Decided, not built
- Date: 14 November 2026
- Source: owner's answer

## Context

A device stores the word lists on its first visit. On later visits the app compares a
version hash and, when it differs, only copies situations onto stored words that have none
(`src/store/useStore.ts:108`, `:188`). A corrected meaning, a fixed typo or an improved
situation never arrives. The owner called this an oversight, not a choice.

Separately, the build shuffles the whole list, so adding one word changes the level of
every other word for new installs (`scripts/build-data.mjs:75`).

## Decision

The intended behaviour is:

1. Content fixes (meaning, spelling, situations) reach existing testers on the next update.
2. Learner progress is never lost when content changes.
3. Adding a new word never moves an existing word to a different level.

The owner asked for this to be recorded, not fixed yet.

## Alternatives rejected

- Freezing content for the length of the test. That is what the code does today by
  accident; the owner does not want it.

## Why

Content is maintained by the developer (0007). If fixes do not reach people who already use
the app, the first testers keep every mistake forever.

## Proposed approach

Described with steps in WEAKNESSES.md item 1. In short: word ids stay permanent, word order
becomes an append-only committed file instead of a fresh shuffle, and on a version change
the stored words are replaced by the bundle while progress (keyed by word id) is left
alone.

## How to apply until it is built

Treat `data/raw` and `data/situations` as frozen. Change them only when the owner asks, and
say in the change that existing installs will not see it.
