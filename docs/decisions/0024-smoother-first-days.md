# 0024: Clear prices, an optional timer, and results that say what to do next

- Status: Built on branch `claude/dummy-payment`, waiting for the owner's review
- Date: 28 November 2026
- Source: the owner's request of 28 November 2026 to fix the high gaps found in the UX review

## Context

The UX review of 28 November 2026 found that a new learner could not see what Premium costs
or what buying it means. A learner also felt rushed by the timer in every learning question.
After a weak session the summary gave a grade and a stamp, but did not say what to do next.
The Tagesquiz and the Mutprobe list did not fit the learner's level.

## Decision

- **Price and terms before buying.** This applies to the local test build with the dummy
  payment only. The Premium page and the Premium wall show Monthly 4.99 EUR and Yearly
  39.99 EUR. They also say: one payment, no automatic renewal, Premium ends on its end date,
  buy again to continue, and progress stays. After paying, the page shows the plan name, the
  end date and that there is nothing to cancel. Settings shows the end date. The live site
  keeps "coming soon".
- **Learning without a timer.** A new setting, `noTimer` ("Learn without a timer"), turns off
  the countdown in learning and review questions. Boss, Mutprobe, Speed and the Tagesquiz
  keep their countdown, because they are tests. A learner who picks "I am new to German" on
  the welcome screen starts with the setting on. After "Time is up" in a learning question, a
  button offers to switch the timer off.
- **Clearer result after a weak session.** German school grades show their English meaning
  next to them, for example "ungenügend · fail". The Bestanden! and Nochmal! stamps get
  "Passed" and "Try again". Below 60% accuracy in a learning stage, the summary says
  "A tough round…", and the main button becomes "practise the missed words" or replay the
  stage, instead of "Next stage". The text after a failed Boss now says what to do.
- **Tagesquiz and Mutprobe that fit the learner.** The Tagesquiz takes 4 A1 words, then 3 A2
  words, then 3 B1 words, easiest first. It is still the same for everyone each day. The mix
  is the tuning value `QUIZ_MIX` in `src/engine/tuning.ts`. The Mutprobe list shows "Best next
  for you": the open Mutprobe that the learner has not passed yet and whose words the learner
  knows best (`bestChallenge` in `src/engine/challenge.ts`). It shows only once some of
  that test's words are known; a "0% ready" suggestion helps nobody.
- **Home numbers agree.** "Weak" means one thing on Home: the words that Weak Words Training
  picks. The Daily Review row says how many more words are due after this round, or
  "N due now, plus M words you often miss".

## Added on 28 November 2026 (second UX round)

- New learners hear each German word spoken by default ("Say German words aloud" is on);
  existing learners keep their saved choice.
- A "How it works" page (`#/help`) explains levels, stages, Boss, Mutprobe, Tagesquiz,
  XP, Combo, Jokers, Klasse, grades, articles and separable verbs. Home and Settings link
  to it.
- Learn cards show one situation without a question as "In context".
- Results list only words that are still weak at the end, say when they come back, and a
  failed weak-words run puts Back first. A failed Boss says the XP still counts.
- Library and list pages show levels passed; passed and mastered level tiles are marked.
- On a computer, multiple-choice shows the 1–4 / A–D keys, and focus lands on the answer
  list (not on option a, so a held Enter cannot answer).
- Animations follow the phone's "reduce motion" setting.

## Alternatives rejected

- A Tagesquiz built from each learner's own words. Friends could no longer compare scores
  (decision 0018).
- Switching the timer off for tests too. Boss and Mutprobe are meant to test recall under
  time.

## Consequences

- Learners who want the countdown keep it. The timer is only off when the learner turns it
  off, or starts as "I am new to German".
- The Tagesquiz still depends on the word order of each list (WEAKNESSES.md item 25).
- The price text is for the dummy payment in the local test build. It must be checked again
  before any real payment is added.

## In the code

`src/lib/premium.ts`, `src/screens/Premium.tsx`, `src/screens/Checkout.tsx`,
`src/components/ui.tsx`, `src/screens/Settings.tsx`, `src/components/Timer.tsx`,
`src/play/SessionRunner.tsx`, `src/screens/Welcome.tsx`, `src/play/Play.tsx`,
`src/engine/daily.ts`, `src/engine/challenge.ts`, `src/screens/Mutprobe.tsx` and
`src/screens/Dashboard.tsx`.
