# 0018: Tagesquiz and word of the day, the same for every learner

- Status: Built on branch `claude/saas-web-app-development-fe193e`, waiting for the owner's review
- Date: 17 November 2026 (commit `7490f8b`)
- Source: built by Claude on the owner's open request of 17 November 2026. The owner has
  not confirmed the details below.

## Context

Apart from reviews, Home looked the same every day, and the only thing a learner could send
to a friend was a passed Mutprobe.

## Decision

- **Tagesquiz**: ten multiple-choice questions a day, alternating "German to meaning" and
  "meaning to German". The words are picked from the date, so everyone gets the same quiz
  in the same order.
- The words come from the free levels of A1, A2 and B1 (nouns, verbs, adjectives, adverbs).
- Since decision 0024 the ten words are 4 from A1, then 3 from A2, then 3 from B1, easiest first.
- The first run of a day is scored and stored. Later runs are practice.
- The result is a row of ticks and crosses. It is shared as coloured squares with the date
  and the score, without the answers.
- It earns XP and counts as a practice day. Like Mutprobe, it only updates the memory of
  words the learner has met before.
- Timers follow the learner's settings; a miss moves on by itself, and there is no pause.
- **Wort des Tages**: one word a day from the same pool, with meaning and pronunciation.

## Alternatives rejected

- A quiz from the learner's own words. It would not be comparable between friends.
- Typed answers. The quiz should take about a minute on a phone.
- Words from Premium levels. A free daily feature should not show paid content.

## Why

A shared daily round gives a reason to open the app every day and a result worth sending.
No server is needed: the date is the seed.

## Consequences

- The quiz depends on the word order of the lists. If a list is rebuilt in a new order
  (WEAKNESSES.md item 1), old and new installs get different quizzes on the same day.
- The shared text contains emoji squares. This is the one place the app uses emoji; the
  interface itself stays on Phosphor icons (DESIGN.md).
- Only the latest scored quiz is stored (`Profile.quiz`). There is no quiz history.

## In the code

`src/engine/daily.ts`, the `quiz` mode in `src/engine/session.ts`, `quizPlay` in
`src/play/configs.ts`, `src/components/Daily.tsx`, the `isQuiz` branches in
`src/play/SessionRunner.tsx`, `QUIZ_SIZE` in `src/engine/tuning.ts`.
