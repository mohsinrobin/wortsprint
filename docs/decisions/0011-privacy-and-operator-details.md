# 0011: Privacy page, bundled fonts, name and public email only

- Status: Built
- Date: 4 November 2026 (commit `5e6e651`)
- Source: owner's instructions, code comments

## Context

The app is public and reachable from the EU, so it needs a privacy notice that matches what
it really does. The operator is a private person.

## Decision

- A Privacy page under Settings states: no account, no tracking, no cookies, progress stays
  on the device, hosting by GitHub Pages.
- Fonts are bundled with the app through `@fontsource`.
- Pronunciation prefers a German voice that runs on the device.
- The operator is shown with name and a public contact email only.
- There is no Imprint page.

## Alternatives rejected

- Google Fonts. It sends each visitor's IP address to a third party. `src/fonts.ts` cites
  GDPR and the LG München ruling of 2022.
- An Imprint page with a postal address. Removed because the owner's home address must stay
  out of the public repo and site.

## Why

Keep every claim on the Privacy page true, and keep the owner's private address private
while the app is free.

## How to apply

- Use the email in `src/lib/legal.ts` for any public contact line, never the owner's
  account email.
- Before the app takes money, add an Impressum (§5 DDG) with a business or virtual address,
  not the home address.
- A change that adds a network request, storage or a third party also updates
  `src/screens/Legal.tsx` and `PRIVACY_UPDATED`.

## In the code

`src/lib/legal.ts`, `src/screens/Legal.tsx`, `src/fonts.ts`, `src/play/speak.ts:10`.
