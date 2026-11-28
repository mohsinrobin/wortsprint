# 0020: A Premium page without a price, and contact by mail draft

- Status: Built on branch `claude/saas-web-app-development-fe193e`, waiting for the owner's review
- Date: 17 November 2026 (commit `89e68e5`)
- Source: built by Claude on the owner's open request of 17 November 2026. The owner has
  not confirmed the details below.

## Context

Locked levels and Mutproben ended in a short "coming soon" notice (0008). There was no
description of Premium and no way for a learner to reach the owner (WEAKNESSES.md item 11).

## Decision

- `#/premium` shows Free and Premium side by side, with numbers computed from the lists.
- The page has no price, because no pricing model is set (0008).
- Its one action, "Tell me when it is ready", opens the learner's mail app with a draft to
  the operator's public address.
- Settings has "Send feedback", also a mail draft. The body ends with the theme and the
  screen size.
- Both links use `mailto:`. The app sends nothing itself, so there is still no backend and
  no third party (0001).

## Alternatives rejected

- A waiting-list form. It needs a server or a form service, which is a third party.
- Showing a placeholder price.

## Why

Mails asking for Premium are a count of interest that costs nothing to collect. Feedback by
mail gives tester reports a place to arrive.

## Consequences

- The owner receives the learner's mail address when a learner writes. The Privacy page has
  a section for this, and `PRIVACY_UPDATED` is 17 November 2026. The wording should be
  checked by the owner.
- `usePaid()` still returns `false` (0008). The page does not unlock anything.

## In the code

`src/screens/Premium.tsx`, `mailto` in `src/lib/legal.ts`, `PremiumNotice` in
`src/components/ui.tsx`, `LinkRow` in `src/screens/Settings.tsx`, `src/screens/Legal.tsx`.
