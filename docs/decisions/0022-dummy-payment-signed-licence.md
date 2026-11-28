# 0022: A dummy payment with a signed licence, for local testing only

- Status: Built on branch `claude/dummy-payment`, waiting for the owner's review
- Date: 28 November 2026
- Source: the owner, 28 November 2026: "the simplest dummy payment, only checked locally;
  first attack it and make sure the payment cannot be bypassed". The owner chose the signed
  licence over a plain "paid" flag.

## Context

Premium had no way to be bought, so the full path "try free levels, pay, use Premium" could
not be tested. The app has no backend and every word list is already in every browser, so
a check that lives only in the browser can never be fully safe.

## Decision

- `scripts/pay-server.mjs` (`npm run pay`, port 4180, listens on 127.0.0.1 only) plays the
  payment provider. It accepts the test card 4242 4242 4242 4242, declines
  4000 0000 0000 0002, owns the price and the length of each plan (Monthly 4.99 EUR, 31 days;
  Yearly 39.99 EUR, 365 days), and returns a licence signed with ECDSA P-256.
- On first start it makes the key pair: the private key in `.pay/private.pem`, the public key
  and the server URL in `.env.local`. Both files are git-ignored.
- The app checks the signature and the expiry date with the public key on every start
  (`src/lib/license.ts`) and keeps the licence in IndexedDB key `license`. A flag or a
  self-made licence does not unlock anything.
- Without `.env.local` (the CI build, so the live site) payment is off: there is no checkout
  and the Premium page still offers the "tell me when it is ready" mail.
- Prices are dummy values, not a pricing decision.

## Alternatives rejected

- A plain `paid = true` flag in the browser: bypassed in seconds from the developer tools.
- A real provider in test mode (Stripe): needs an account and a backend.

## Consequences

- Still open without a backend (WEAKNESSES.md item 30): the premium word lists are public
  JSON files, a rewritten app script skips every check, a licence copied to another browser
  works there, and moving the device clock back revives an expired licence.
- Testing needs `npm run pay`, then `npm run build` and `npm run preview`.
- The live site makes no new network request, so the Privacy page is unchanged.
