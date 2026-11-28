# Releases and rollback

The live site (https://mohsinrobin.github.io/wortsprint/) always shows what is on `main`.
Each released version has a git tag. Switching versions makes `main`'s files equal to a
tag and pushes; the deploy workflow then publishes it. History is never rewritten, so a
switch can always be switched back.

| Tag | What it is | Live from |
|---|---|---|
| `v1` | The tester version before 28 November 2026 (`4e79d65`), plus a `sw.js` that removes v2's service worker from phones | 28 November 2026 only as a rollback target |
| `v1-original` | `4e79d65` exactly as it was live, for reference. Do not deploy it after v2 (see below) | until 28 November 2026 |
| `v2` | Daily goal, Jokers, Tagesquiz, welcome screen, Premium page, offline install (PR #1) | 28 November 2026 |
| `v3` | Learning without a timer, easier Tagesquiz order, clearer results and locks, a Best next Mutprobe, a Content-Security-Policy. The dummy payment, prices and level order exist only in local test builds (PR #2) | 28 November 2026 |

## Switch the live site

Run in the main folder (`german word game`), which has `main` checked out:

```bash
scripts/switch-version.sh v2
```

The script checks that the folder is clean and up to date, makes a commit "Put v2 live",
and asks before it pushes. After the push the deploy takes about a minute
(`gh run watch` shows it). Going forward again is the same with `v2`.

## What happens on testers' phones

- **v2 to v1**: the next time a tester opens the app, the browser loads v1. It also checks
  v2's service worker for an update, finds v1's `sw.js`, and that file deletes the cached
  files and removes the worker. From the next start on, the app needs the network again,
  as v1 always did. This is why `v1-original` must not be deployed after v2: it has no
  `sw.js`, so the worker would stay on phones.
- **v1 to v2**: v2 registers its worker again on the next start.
- **v3 to v2 and back**: both have a worker, so the next start simply loads the other
  version's files. v2 keeps the settings v3 added (no timer, level order) without using them.
- **Progress** survives both directions. v1 keeps the fields v2 added (XP per day,
  Jokers, daily goal) without using them. Days played under v1 count for the streak in
  v2 but have no XP, so the calendar shows them in the lighter colour.

## Make a new version

1. Merge the work to `main` (that deploys it).
2. Tag the merge commit and push the tag:

```bash
git tag -a v3 -m "Short description" && git push origin v3
```

3. Add a row to the table above.
