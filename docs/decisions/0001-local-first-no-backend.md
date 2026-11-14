# 0001: No accounts, no backend, no analytics

- Status: Built
- Date: 3 November 2026
- Source: owner's choice for the first test, recorded in session notes

## Context

The first version goes to two testers who use it on their phones and give feedback in
person. A commercial product with sign-in is planned for a later phase.

## Decision

The app is static files on GitHub Pages (public repo `mohsinrobin/wortsprint`, deployed by
GitHub Actions on every push to `main`). There are no accounts, no server and no tracking.
Words and progress are stored in the browser's IndexedDB.

## Alternatives rejected

- Accounts with progress stored on a server. Postponed to the SaaS phase.
- Analytics or progress tracking. Not wanted for the first test.

## Why

The owner wants quick feedback on the experience first and can talk to the testers
directly, so nothing needs to be measured or stored centrally.

## Consequences

- Progress belongs to one browser on one device. Clearing site data or switching phone
  loses it (see 0016).
- The repo name, Pages URL and database name must stay stable, because progress is tied to
  that origin.
- All word lists are public files, so the Premium lock cannot protect content (see 0008).

## In the code

`src/store/db.ts`, `src/store/useStore.ts`, `.github/workflows/deploy.yml`.
