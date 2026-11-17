# 0021: "?demo" opens the app with a month of sample progress

- Status: Built on branch `claude/saas-web-app-development-fe193e`, waiting for the owner's review
- Date: 17 November 2026 (commit `21e1b49`)
- Source: built by Claude for the owner's investor pitch, mentioned in the request of
  17 November 2026. The owner has not confirmed the details below.

## Context

A new visitor sees an empty dashboard. The streak, Jokers, reviews, calendar and report
card only fill up after weeks of use, so they cannot be shown in a pitch.

## Decision

- `?demo` in the URL opens the database `wortsprint-demo` and fills it once with sample
  progress: eight finished levels, one in progress, a 23-day streak with one Joker used,
  reviews due today, badges and two passed Mutproben.
- Real progress is in another database and is never touched.
- The sample data is built with the real engine functions and loads as a separate chunk.

## Alternatives rejected

- Screenshots or a recorded video. A live app can be handed to the investor.
- Unlocking Premium in the demo. The lock and the Premium page are part of what is shown.

## Consequences

- The demo is reachable on the live site by anyone who adds `?demo`. It unlocks nothing.
- The demo database keeps what the presenter does in it. To start fresh, clear the site
  data, or delete the database `wortsprint-demo` in the browser's developer tools.

## In the code

`src/store/demo.ts`, `DEMO` in `src/store/db.ts`, the demo branch of `init` in
`src/store/useStore.ts`.
