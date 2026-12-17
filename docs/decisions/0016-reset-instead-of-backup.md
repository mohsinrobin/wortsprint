# 0016: "Reset progress" is the only data control; no backup

- Status: Built
- Date: 3 November 2026 (backup removed with the admin tools), described 14 November 2026
- Source: commit `4ce772d`, owner's answer

## Context

The MVP could export and restore a JSON backup. That went away with the other admin tools
(0007). There are no accounts (0001), so progress exists in one browser only.

## Decision

The learner has one control over saved data: Settings, "Your progress", "Reset progress".
The owner described the intended use: someone picks A2, finishes three levels, resets, and
starts again from zero as a fresh learner.

Reset clears word memory, level progress, Mutprobe results, XP, streak and badges. Words
and settings stay.

## Alternatives rejected

- Keeping export and restore in Settings.

## Why

The owner sees starting over as the need. No reason beyond that was given.

## Update 28 November 2026

A progress file was added after all, see 0025. Reset stays as described here.

## Not decided

What happens when a learner clears site data, switches phone, or the browser evicts the
storage: the progress is gone and cannot be recovered. The owner's answer did not cover
this case. Treat recovery as undecided; accounts in the SaaS phase are the likely answer
but that is not confirmed. See WEAKNESSES.md item 5.

## In the code

`resetProgress` in `src/store/useStore.ts:423`, the button in `src/screens/Settings.tsx:104`.
