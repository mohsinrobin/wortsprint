# 0017: A daily XP goal, a week strip and Jokers that protect the streak

- Status: Built on branch `claude/saas-web-app-development-fe193e`, waiting for the owner's review
- Date: 17 November 2026 (commit `b3ba0ad`)
- Source: built by Claude on the owner's open request of 17 November 2026 to add what makes
  learners come back every day. The owner has not confirmed the details below.

## Context

The app had a streak number in the top bar and nothing else that pulled a learner back each
day. Missing one day reset the streak to zero.

## Decision

- **Daily goal in XP.** Three choices: Light 100, Regular 200, Intense 400. The default is
  100. XP was chosen because every answer already shows "+n XP".
- **Day card.** Home opens with a ring for today's XP, the week from Monday to Sunday with a
  tick per practised day, and one sentence about the streak. The same card is shown after
  every session.
- **Jokers.** A Joker covers one missed day. One is earned on every 7th day of a streak, and
  a learner holds at most two. A covered day keeps the streak alive and is not counted in
  it. Jokers are spent automatically at the next start, and only when they cover every
  missed day.
- **Activity view.** The folded progress section shows a practice calendar of 15 weeks and
  the reviews due over the next 7 days.
- Weekday initials are German (Mo, Di, Mi, Do, Fr, Sa, So) in every language, like
  "Mutprobe".

## Alternatives rejected

- A goal in minutes or in words. Minutes need a clock that pauses correctly; words need a
  list of ids per day. XP needs one number per day.
- Resetting the streak on any missed day, as before.
- Selling Jokers or tying them to Premium. Nothing is on sale yet (0008).

## Why

The name "Joker" comes from German schools, where a Hausaufgaben-Joker excuses one missed
homework. The numbers 100/200/400, 7 and 2 are first guesses (0014).

## Consequences

- `Profile` gained `days` (XP per local day), `jokers` and `frozenDays`; `Settings` gained
  `dailyGoal`. Old saves get the defaults on load.
- XP is booked when a session ends. A session that is quit earns nothing for the day.
- Testers who practised before this change have practice days without XP; the calendar
  shows those days in the lighter colour.

## In the code

`src/engine/tuning.ts`, `src/engine/stats.ts` (`currentStreak`, `applyJokers`, `logSession`,
`weekOf`, `reviewForecast`), `src/components/DayCard.tsx`, `src/components/Activity.tsx`,
`finishSession` and `init` in `src/store/useStore.ts`.
