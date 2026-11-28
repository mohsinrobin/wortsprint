# 0023: Paid learners choose the level order: open or step by step

- Status: Built on branch `claude/dummy-payment`, waiting for the owner's review
- Date: 28 November 2026
- Source: the owner's message of 28 November 2026, after the user test report

## Context

Under decision 0008, a paid learner had to pass every earlier level's Boss before a Premium
level opened, and every earlier Mutprobe before a Premium Mutprobe. Testers who paid saw
"Locked" on Level 6 with no reason. The owner said a paying learner must not be held back.

## Decision

- A paid learner picks a "level order" (setting `levelOrder`):
  - "Open" (the default): every Premium level and every Premium Mutprobe is open at once.
  - "Step by step": a Premium level opens when the Boss of the level just before it is
    passed. A Premium Mutprobe opens when the Mutprobe just before it is passed. The lock
    screen says which Boss to pass and offers to take that Boss straight away ("test out"),
    even if that level's earlier stages are not done.
- The choice is offered once on the screen right after paying. It can be changed any time
  in Settings. The row only shows for paid learners.
- Free learners see no change. Levels 1 to 5 and Mutprobe 1 to 5 open in any order, and 6
  and up need Premium.

## Alternatives rejected

- Keep the old rule and only explain it. A paying learner would still feel held back.
- Open everything with no choice. Some learners want the structure of one level after
  another.

## Consequences

- A paid learner who picks "Step by step" can still wait on a Boss, but the lock now says
  which Boss and lets them take it at once.
- Decision 0008 is changed in part. Its Decision section now points here.

## In the code

`isLevelUnlocked` in `src/engine/levels.ts`, `isChallengeUnlocked` in
`src/engine/challenge.ts`, `levelOrder` in Settings (`src/types.ts`), the choice in
`src/screens/Checkout.tsx`, the Settings row in `src/screens/Settings.tsx`, and the lock
screens in `src/screens/LevelView.tsx` and `src/screens/Mutprobe.tsx`.
