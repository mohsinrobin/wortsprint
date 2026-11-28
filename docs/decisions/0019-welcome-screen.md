# 0019: New learners answer two questions before Level 1

- Status: Built on branch `claude/saas-web-app-development-fe193e`, waiting for the owner's review
- Date: 17 November 2026 (commit `5deaad2`)
- Source: built by Claude on the owner's open request of 17 November 2026. The owner has
  not confirmed the details below.

## Context

A first visit opened A1 Level 1 for everyone and never said what the app is.

## Decision

- A learner with no finished session and no completed welcome sees one screen: a headline,
  one sentence about the method, "Where do you start?" (A1, A2, B1) and "How much each
  day?" (the three daily goals of 0017).
- "Start learning" opens Home with Level 1 of the chosen list.
- There is no form, no name and no account.
- Learners who already finished a session never see the screen.

## Alternatives rejected

- A placement test. It would delay the first word by minutes.
- Several onboarding pages. One screen with two taps is faster.
- Offering Extra as a start. It comes after B1.

## Consequences

- `Settings` gained `onboarded` and `startList`. The start list only decides which Level 1
  Home offers first; every list stays open in the Library.
- The Privacy page stays reachable from the welcome screen.

## In the code

`src/screens/Welcome.tsx`, `isNew` in `src/App.tsx`, `continueTarget` in
`src/play/configs.ts`.
