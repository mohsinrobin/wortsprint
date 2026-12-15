# 0025: Learners can save their progress to a file and load it again

- Status: Built 28 November 2026, awaiting review
- Date: 28 November 2026
- Source: owner's answer before the SaaS hand-over

## Context

Progress lives in one browser (0001). Clearing site data, a new phone or Safari's storage
eviction loses it for good (WEAKNESSES.md item 5). Decision 0016 kept only "Reset". Before
selling, the owner wants learners to be able to keep a copy and move it.

## Decision

Settings, "Your progress", has "Save progress to a file" and "Load progress from a file"
next to Reset. The file holds word memory, level progress, Mutprobe results, profile (XP,
streak, Jokers, badges) and settings. Loading replaces this device's progress after a
confirmation.

- The words are not in the file. They come from the bundle, so a loaded file never brings
  back old content.
- The Premium licence is not in the file. It stays with the browser it was bought in; the
  real payment system (Odoo) will handle restoring a purchase.
- Nothing is sent anywhere: the file is made and read in the browser.

## Alternatives rejected

- Reviving the old JSON backup. It stored the whole word lists and left out Mutprobe
  results.
- Accounts with sync. Planned with the SaaS backend, not part of this release.

## In the code

`exportProgress` and `importProgress` in `src/store/useStore.ts`. A loaded file is checked
when `init()` reads it back (`src/store/clean.ts`, used by `loadSnapshot` and `init()`):
entries that are not objects are dropped, and a field of the wrong type (a due date of
"soon") gets its default, so a hand-edited file cannot break Home. The buttons are in
`src/screens/Settings.tsx`.
