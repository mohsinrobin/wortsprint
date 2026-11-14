# 0009: Mutprobe, 50 fixed hard tests

- Status: Built
- Date: 4 November 2026 (commits `79f796e`, `7b0f519`)
- Source: owner's request and the design agreed in that session

## Context

The owner asked for a challenge section that plays on learners' pride: a place to prove
what they know, with no teaching. "Mutprobe" means test of courage.

## Decision

- 50 tests of 20 words each, mixed from A1 up to Extra and harder as the number rises
  (bands of ten: mostly A1 first, mostly B1 and Extra last).
- The lists are fixed, so Mutprobe 17 is the same for everyone and on every retry.
- No learning step, no hint button, Hard timers whatever the settings say, strict typo
  tolerance.
- Three lives. The third mistake ends the run. Passing means all 20 answered with fewer
  than three mistakes.
- A "Ready" meter shows the share of the test's words the learner already knows. Below 60%
  the start page warns; it never locks.
- A share button appears after passing.
- Situation questions always show the letter clue (first letter and length), because a
  scene often fits more than one word and each miss costs a life.
- A run only updates the memory of words the learner has met before.

## Alternatives rejected

- Locking a test until the learner is ready. Replaced by the warning.
- Random words per run.

## Not built

A "my answer is also right" appeal button was offered as optional and left out.

## Why

- The section itself: stated by the owner, to challenge learners' ego.
- Always-on clue: from commit `7b0f519`, a scene often fits more than one word, there is no
  hint button, and a miss costs a life.
- Fixed lists: the build script's comment gives the aim, the same test for everyone and on
  every retry.
- Warn instead of lock, three lives, 60%: no reason recorded. The numbers are first guesses
  (see 0014).

## In the code

`scripts/build-challenges.mjs`, `src/data/challenges.json`, `src/engine/challenge.ts`,
`src/screens/Mutprobe.tsx`, and the `isChallenge` branches in `src/play/SessionRunner.tsx`
(`:97` timers, `:117` clue, `:186` typo rule, `:215` memory, `:239` lives).
