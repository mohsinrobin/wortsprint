# Decisions

One file per decision: context, decision, alternatives rejected, why. "Why" comes from the
owner's own answers, commit messages or code comments. Where no reason was recorded, the
file says so instead of guessing.

Status is **Built** (the code does this today), **Decided, not built** (the owner wants
it; the code does not do it yet and WEAKNESSES.md tracks the gap) or **Awaiting review**
(built by Claude on branch `claude/saas-web-app-development-fe193e` on 17 November 2026
from an open request; the owner has not confirmed the details or merged it).

| # | Decision | Status |
|---|---|---|
| [0001](0001-local-first-no-backend.md) | No accounts, no backend, no analytics; progress stays in the browser | Built |
| [0002](0002-noun-articles-required.md) | A noun typed without the right article is wrong | Built |
| [0003](0003-english-only-for-now.md) | English meanings and interface only; other languages later | Built |
| [0004](0004-hand-written-situations.md) | Three hand-written situations for every bundled word | Built |
| [0005](0005-mixed-levels-fixed-order.md) | 20-word levels that mix word types in one fixed order | Built |
| [0006](0006-two-themes.md) | Two themes, Schulheft and Fahrplan | Built |
| [0007](0007-no-admin-tools-in-app.md) | No import, editing or backup in the app; leftover code gets deleted | Built, cleanup pending |
| [0008](0008-free-tier-and-premium.md) | First 5 levels and 5 Mutproben free and open in any order; paying unlocks all | Built, payment missing |
| [0009](0009-mutprobe.md) | Mutprobe: 50 fixed hard tests, three lives, warn but never lock | Built |
| [0010](0010-stand-in-answers-and-letter-clue.md) | Accept a fitting other word; show a letter clue when words overlap | Built |
| [0011](0011-privacy-and-operator-details.md) | Privacy page, bundled fonts, name and public email only | Built |
| [0012](0012-content-updates.md) | Content fixes reach existing installs without losing progress or moving words | Built |
| [0013](0013-offline-install.md) | The app works fully offline and installs on Android and iPhone | Awaiting review, not tested on a phone |
| [0014](0014-tuning-values-in-one-config.md) | All tuning values live in one commented config file | Started |
| [0015](0015-branch-workflow.md) | Work on branches; merging to `main` deploys to testers | In force |
| [0016](0016-reset-instead-of-backup.md) | "Reset progress" is the only data control; no backup | Built |
| [0017](0017-daily-goal-and-jokers.md) | A daily XP goal, a week strip and Jokers that protect the streak | Awaiting review |
| [0018](0018-tagesquiz-and-word-of-the-day.md) | Tagesquiz and word of the day, the same for every learner | Awaiting review |
| [0019](0019-welcome-screen.md) | New learners answer two questions before Level 1 | Awaiting review |
| [0020](0020-premium-page-and-mail-contact.md) | A Premium page without a price, and contact by mail draft | Awaiting review |
| [0021](0021-demo-mode.md) | "?demo" opens the app with a month of sample progress | Awaiting review |
| [0022](0022-dummy-payment-signed-licence.md) | A dummy payment with a signed licence, for local testing only | Awaiting review |
| [0023](0023-level-order-for-premium.md) | Paid learners choose the level order: open or step by step | Awaiting review |
| [0024](0024-smoother-first-days.md) | Clear prices, an optional timer, and results that say what to do next | Awaiting review |
| [0025](0025-progress-file.md) | Learners can save their progress to a file and load it again | Awaiting review |

To add one: copy the layout of an existing file, use the next number, add a row here.
