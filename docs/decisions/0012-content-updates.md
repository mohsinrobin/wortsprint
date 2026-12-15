# 0012: Content fixes reach existing installs without losing progress or moving words

- Status: Built 28 November 2026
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

## How it works now

- `data/order/<list>.json` holds every word id in level order, generated once from the
  lists as they were live in v3, so no level changed. `scripts/build-data.mjs` places words
  by it. A new word is appended at the end. A word missing from `data/raw` stops the build,
  because removing one would move every later word.
- A spelling fix that changes a word's id is mapped back to the old id in
  `data/order/renames.json` (`{"new-id": "old-id"}`), so progress stays attached.
- On a new bundle version the app replaces the stored words with the downloaded list and
  refreshes the list's name and description (`init` in `src/store/useStore.ts`). Progress
  is keyed by word id and level index, which the frozen order keeps valid.
- `npm run challenges` refuses to overwrite `src/data/challenges.json` without `--force`,
  since the 50 Mutproben are stored by number on every device.
- `src/data/content.test.ts` checks the order, every shown answer, articles, situations and
  the Mutprobe ids on every `npm test`.

One exception was made once, on 28 November 2026: the section header "Extra Nouns - 1403"
had been read as a word (`extra-n-extra-nouns`, Extra level 9, and Mutprobe 38). It was
removed, which moved Extra levels 9 and up by one word. Nobody could own progress there
yet, because Premium was never sold. Mutprobe 38 got `extra-n-finanzierung` in its place.
The parser now skips such header lines.

## Rules for content changes

- Fix a word in place; never delete a line from `data/raw`.
- Add new words at the end of their section.
- If a fix changes the German lemma, add the rename to `data/order/renames.json`.
- Run `npm run data` and `npm test`; commit the generated files.
