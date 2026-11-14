# 0015: Work on branches; merging to `main` deploys to testers

- Status: In force from 14 November 2026
- Source: owner's answer

## Context

Until 14 November 2026 every change was pushed straight to `main`. A push to `main` runs the
deploy workflow, so each push went live to testers within minutes. There is no lint or
format standard.

## Decision

- Work happens on branches, normally in a git worktree.
- A branch is merged to `main` only after it was checked: `npm test`, `npm run build`, and a
  look at the change in the browser.
- Merging to `main` is deploying to testers. Treat it with that care and ask the owner
  first.

## Alternatives rejected

- Continuing to push straight to `main`.

## Why

`main` is what testers use. A broken push breaks their app, and their progress lives in the
same origin.

## Related

No ESLint or Prettier is installed. The recommended setup is in WEAKNESSES.md item 12; the
owner asked for nothing to be installed yet.

## In the code

`.github/workflows/deploy.yml` (trigger: push to `main`).
