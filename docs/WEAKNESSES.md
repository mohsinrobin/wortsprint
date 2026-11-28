# Weaknesses

Bugs, risks and debt, ranked by priority. Written 14 November 2026 against commit `2953eb3`.
Updated 17 November 2026 for the work on branch `claude/saas-web-app-development-fe193e`:
fixed items moved to the list at the bottom, items 23 to 29 added. Item numbers never
change, because other documents refer to them.

Each item carries an evidence label:

- **Confirmed in browser**: reproduced on 14 November 2026 in the dev build
  (`npm run dev`, desktop Chromium, a throwaway `?profile=` database).
- **From code only**: read in the source, not reproduced.
- **Owner report**: told by the owner, not reproduced.

Nothing here was tested on a phone. When an item is fixed, delete it or move it to a
"Fixed" list at the bottom with the commit.

| # | Item | Priority | Evidence |
|---|---|---|---|
| 1 | Content fixes never reach existing installs; adding a word reshuffles levels | P1 | Confirmed in browser |
| 5 | Progress can disappear and cannot be recovered | P1 | From code only |
| 7 | Premium lock is client-side; every word is downloaded and public | P2 | Confirmed in browser |
| 9 | Dead code the owner wants deleted | P2 | From code only |
| 10 | Some situations are hard to understand | P2 | Owner report |
| 11 | Tester reports are not tracked (a feedback link now exists) | P2 | Process |
| 12 | No ESLint or Prettier; stale `eslint-disable` comments | P2 | From code only |
| 13 | Tuning values are scattered | P2 | From code only |
| 14 | Only the engine is tested; CI does not check generated files | P2 | From code only |
| 16 | Dashboard recomputes all statistics on every render | P3 | From code only |
| 18 | English text outside the string table | P3 | From code only |
| 19 | Vibration ignores the sound switch | P3 | From code only |
| 20 | The always-on situation hint gives full credit | P3 | From code only |
| 21 | One 540 kB JavaScript chunk | P3 | Build output |
| 22 | Small code smells | P3 | From code only |
| 23 | Offline start and install were never tried on a phone | P1 | Not tested |
| 24 | The new features have no owner sign-off and no tester has seen them | P1 | Process |
| 25 | The Tagesquiz depends on the word order of the lists | P2 | From code only |
| 26 | Store, startup and the new screens still have no tests | P2 | From code only |
| 27 | "Say German words aloud" was not listened to | P3 | Not tested |
| 28 | The demo mode is reachable on the live site | P3 | From code only |
| 29 | Privacy wording for mail contact was not reviewed | P2 | Process |

Security has its own section at the end. No serious security issue was found.

---

## P1

### 1. Content fixes never reach existing installs; adding a word reshuffles levels

**Evidence: confirmed in browser.** In a test profile, one stored word's meaning and first
situation were changed to "STALE…" and the stored bundle version was set to an old value,
which is exactly the state of a device that installed before a content fix. After reload
the stale meaning and situation were still there and were shown on the Learn card, while the
stored version had advanced to the current hash. The device now believes it is up to date
and will never try again.

Where:

- `src/store/useStore.ts:108` `mergeBundledSituations` copies situations only onto stored
  words that have none. It ignores `de`, `en`, `variants`, `article`, `pos`, changed
  situations, new words and removed words.
- `src/store/useStore.ts:188` marks the new version as installed after that partial merge.
- `src/store/useStore.ts:196` refreshes a list's description but not its name, so renaming
  "Extra Vocabulary" would not reach existing installs either.
- `scripts/build-data.mjs:75` shuffles the whole list on every build. One added or removed
  line in `data/raw` gives every word a new position, so a new install gets different levels
  from an old one, and level progress (`a1:3`) means different words on different devices.
- `scripts/build-data.mjs:66` numbers duplicate ids (`-2`) by file order, so inserting an
  earlier duplicate renames a later word's id and detaches its progress.

Intended behaviour (decision 0012): fixes arrive on the next update, progress is never
lost, an added word never moves an existing word.

Proposed approach:

1. **Freeze the order in a committed file.** Add `data/order/<list>.json`, an array of word
   ids, generated once from today's `public/collections/*.json` so current levels stay
   exactly as they are. `build-data.mjs` then places words by that file. Ids not in the file
   are appended at the end (they first fill the last partial level, then form new levels).
   A removed word keeps its slot as a retired entry that play skips, so nothing shifts.
2. **Make ids permanent.** Store the id of each raw line in the order file or next to the
   entry, so a duplicate suffix never depends on file order.
3. **Let the bundle win at runtime.** On a version change, replace the stored `words:<list>`
   with the downloaded list, and refresh the collection's name and description. This is safe
   because learners cannot edit words (decision 0007). Progress is keyed by word id and
   level progress by level index, and both stay valid when order is append-only.
4. **Freeze `src/data/challenges.json`.** `npm run challenges` reshuffles its pools when the
   lists change, which would change all 50 tests under results that are stored by test
   number. Regenerate it only on purpose.
5. **Tests.** A store-level test with two fake bundle versions: a corrected meaning arrives,
   `progress` is untouched, a new word lands at the end, no existing word changes level. An
   engine test that every id in `challenges.json` exists in the bundles.
6. **First release.** Existing testers hold the current version hash. The fix reaches them
   when the hash changes, so ship it together with a content change or add a schema number
   to the hash.

Until this is built, treat `data/raw` and `data/situations` as frozen.

### 5. Progress can disappear and cannot be recovered

**Evidence: from code only.** One related observation in the browser: after
`navigator.storage.persist()` ran, `navigator.storage.persisted()` still returned `false`
in the test browser.

Where: `src/main.tsx:10` asks for persistent storage and ignores the answer. There is no
export, no sync and no account (decisions 0001, 0016).

Ways progress is lost today: the learner clears site data; the learner changes phone or
browser; the browser evicts the origin's storage. Safari is documented to delete
script-written storage for sites that go unused for some days and are not on the Home
Screen. That behaviour was not tested here.

Since the app can be installed (item 23), one more way exists: on iPhone an app added to
the Home Screen may get its own storage, separate from Safari. If so, a tester who installs
it starts from zero. Not tested.

Not decided: whether recovery matters before accounts exist (decision 0016). Options, from
small to large: tell the learner in Settings that progress lives on this device only; a
"Move my progress" export and import in Settings; accounts with sync in the SaaS phase.

---

## P2

### 7. Premium lock is client-side; every word is downloaded and public

**Evidence: confirmed in browser** for the download: a first visit fetched all four lists,
2.5 MB uncompressed and 5,895 words, while 400 words (5 levels × 20 words × 4 lists) are
playable. From code for the lock.

Where: `src/lib/premium.ts:4`, `src/engine/levels.ts:62`, `src/engine/challenge.ts:34`,
`src/store/useStore.ts:168`. The lists are also in the public repo.

Impact: once payment exists, anyone can read the content or flip the check in the browser.
A first visit on mobile data downloads about fifteen times more words than it can use.

Proposed direction, for the SaaS phase: serve premium lists only to paid accounts from a
backend, and ship only the free levels with the app. Until then this is accepted
(decision 0008).

### 9. Dead code the owner wants deleted

**Evidence: from code only**, by searching for callers. Decision 0007.

- `src/store/useStore.ts`: `importEntries` (`:235`), `addBundled` (`:256`), `addWord`
  (`:268`), `updateWord` (`:274`), `deleteWord` (`:279`), `renameCollection` (`:290`),
  `deleteCollection` (`:295`), `exportBackup` (`:388`), `importBackup` (`:407`), their types
  (`:82` to `:88`, `:95`, `:96`), and the helpers only they use: `uid` (`:116`),
  `entryToWord` (`:120`), `keyOf` (`:130`), `setWords` (`:143`), `persist.collections`
  (`:134`), `persist.words` (`:135`).
- `src/store/db.ts`: `deleteWords` (`:39`), `clearAll` (`:47`).
- `src/data/parse.ts`: `readCsv` (`:152`), `HEADER_ALIASES` (`:185`), `parseCsv` (`:192`),
  `parseJson` (`:226`), `parseAny` (`:253`). Only tests call them
  (`src/engine/engine.test.ts:34` to `:52`); the pipe-format test should move to `parseText`.
- `src/i18n/strings.ts`: 52 keys nothing references: `appTagline continueLearning startLevel
  nothingDue noWeak wordsDue badges importWords chooseFile pasteHere importInto
  newCollection collectionName importBtn importedN issuesN validN duplicatesSkipped
  restoreBundled restoreHelp add deleteCollection confirmDeleteCollection rename open
  manageWords addWord german english bengali partOfSpeech save cancel edit delete
  confirmDeleteWord situationsLabel theAnswer youChose noPauseSpeed learnCard pressEnter
  answered interfaceLang meaningLangHelp backup exportBackup importBackup backupRestored on
  grade sessionGrade`. Several key families are built at runtime (`stage_`, `pos_`,
  `state_`, `badge_`, `req_`, and others), so check each key before deleting.
- Guards that become unreachable once words cannot be deleted:
  `src/play/SessionRunner.tsx:127`, `src/play/Play.tsx:136`.
- Needs one confirmation first (decision 0003): the Bengali table
  (`src/i18n/strings.ts:310` to `:550`), Bengali templates (`src/engine/situations.ts:40`),
  the `bn` branches in `src/engine/questions.ts:27` and `:33`, `Word.bn`, and the
  'Hind Siliguri' font named in `src/index.css:39`, `:40`, `:115`, `:116` and `:188` to
  `:191`, which is not bundled.

Keep: `parseText`, `parseGerman`, `detectPos`, `slugify`, `senses`, `splitTopLevel`,
`expandOptional`, and the branch that restores a missing bundled list
(`src/store/useStore.ts:177`), which protects early testers.

### 10. Some situations are hard to understand

**Evidence: owner report.** All 17,685 situations were written by Claude Opus 5.5 and pass
the automatic check (3 per word, 15 to 260 characters, answer not in the text). No person
has reviewed them all. The owner found some hard to understand and allows them to be
polished.

Proposed approach:

1. Start with what every new visitor sees: levels 1 to 5 of each list, 400 words and 1,200
   situations.
2. Review against written rules and add those rules to decision 0004. Suggested rules: plain
   English a beginner can read; one scene in one or two sentences; the scene points to this
   word and not to a near-synonym in the same list; for a word with several meanings, the
   three situations cover different ones.
3. Re-run `node scripts/check-situations.mjs <chunk>`, then `npm run data`.

Rewritten situations reach existing installs only after item 1 is fixed.

### 11. Tester reports are not tracked

**Evidence: process.** Settings has a "Send feedback" link since commit `89e68e5`. It opens
the learner's mail app with a draft to the public address (decision 0020). What is still
missing is a place where reports are written down. The fixes of 4 to 8 November 2026 are
visible only in commit messages.

Suggested, in order of effort: a log in the repo (`docs/FEEDBACK.md`, one line per report
with date, device, what happened and status), then GitHub Issues with a `tester-report`
label once reports become frequent. The repo is public, so leave names out.

### 12. No ESLint or Prettier; stale `eslint-disable` comments

**Evidence: from code only.** `package.json` has no linter or formatter. Three comments
disable a rule that nothing checks: `src/play/SessionRunner.tsx:108`, `:121`, `:134`
(`react-hooks/exhaustive-deps`).

Recommended setup, not installed:

- ESLint 9 with a flat `eslint.config.js`: `typescript-eslint` recommended rules,
  `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh`.
- Prettier with the current style written down: single quotes, semicolons, 2 spaces, and a
  wide `printWidth` (about 160 to 200), so the first run does not rewrap every file.
- Scripts `lint` and `format:check`, both run in `.github/workflows/deploy.yml` before the
  build.
- One formatting commit on its own, so it does not hide real changes.

With `react-hooks/exhaustive-deps` active, the three disabled spots need a real look: each
memo leaves out dependencies on purpose so a question is rebuilt only when the step changes.

### 13. Tuning values are scattered

**Evidence: from code only.** Decision 0014 lists every value and its file. The owner wants
one commented config file and no value changed until tester data exists.
`src/engine/tuning.ts` exists since 17 November 2026 and holds the new values (daily goals,
Jokers, quiz size). The older values have not been moved.

### 14. Only the engine is tested; CI does not check generated files

**Evidence: from code only.**

- `src/engine/engine.test.ts` holds all 39 tests. Nothing tests `init()` (install, restore,
  version merge, settings migration at `src/store/useStore.ts:205` to `:214`),
  `finishSession`, saving, or any component. Items 1, 2 and 3 all sit in that untested area.
- CI runs `npm test` and `npm run build`. It does not run `npm run data` or
  `npm run challenges`, so a commit can change `data/` without the generated files. They
  were in sync on 14 November 2026 (rebuilt in a scratch copy and compared byte for byte).
- No test checks that every id in `src/data/challenges.json` exists in the lists. A missing
  word is skipped silently (`src/play/SessionRunner.tsx:127`), and that Mutprobe can then
  never be passed, because passing needs all 20 answered (`src/engine/challenge.ts:47`).

Proposed: a CI step that regenerates both outputs and fails on `git diff`; the id test; a
store test with a fake IndexedDB for the three P1 items when they are fixed.

---

## P3

### 16. Dashboard recomputes all statistics on every render

**From code only.** `src/screens/Dashboard.tsx:43` reads `Date.now()` during render and uses
it as a dependency of three `useMemo` calls (`:46`, `:50`, `:52`), so none of them ever
reuses a result. Each render walks all 5,895 words several times and sorts the due and weak
lists. Fix: round `now` to the minute, or keep it in state.

### 18. English text outside the string table

**From code only.** It matters when a second language is added (decision 0003).
`src/components/Timer.tsx:64` ("seconds left"), `src/screens/CollectionView.tsx:32`,
`src/screens/LevelView.tsx:33`, and the whole Privacy page (`src/screens/Legal.tsx`).
"Mutprobe", "Bestanden!" and "Nochmal!" are German on purpose.

### 19. Vibration ignores the sound switch

**From code only.** `src/lib/sfx.ts:72` vibrates before it checks `enabled` (`:79`). A
learner who turns sound off still gets vibration, and there is no setting for it.

### 20. The always-on situation hint gives full credit

**From code only.** A hint used through the button counts as an assisted answer and earns
half strength. With "always show the hint" on, the same hint is shown on every situation
question and the answer counts in full (`src/play/SessionRunner.tsx:224`). The Situations
stage then works like the Recall stage with a higher weight. Decide whether that is wanted.

### 21. One 540 kB JavaScript chunk

**Build output.** `npm run build` warns about a single chunk of 540 kB (164 kB gzipped).
`motion`, the icon set and `canvas-confetti` load on every screen. Splitting the Play screen
into its own chunk would cut the first load. Low priority next to the 2.5 MB of word lists
(item 7).

### 22. Small code smells

**From code only.**

- `vite.config.ts:12` casts the config `as never` to allow the `test` key. Importing
  `defineConfig` from `vitest/config` removes the cast.
- `src/screens/CollectionView.tsx:158` hard-codes `20` where `LEVEL_SIZE` exists.
- `src/play/Play.tsx:136` calls `onNext()` during render.
- `tsconfig.json` includes only `src`, so `scripts/*.mjs` are not type-checked.
- `buildLevels` sorts a whole list each time it is called; `finishSession` and the Summary
  call it for one level (`src/store/useStore.ts:330`, `src/play/Play.tsx:233`).

### 23. Offline start and install were never tried on a phone

**Evidence: not tested.** Checked on 17 November 2026 in desktop Chromium only, with the
production build (`npm run preview`): the service worker became active, 29 files were
cached, and with the server stopped a reload still showed Home with both fonts loaded.

Not checked: Android Chrome's install prompt, "Add to Home Screen" in iPhone Safari, the
icon on a real home screen, whether an installed iPhone app shares storage with Safari
(item 5), and an update from one deployed build to the next. Priority P1 because the
first deploy registers the worker on every tester's phone. Check on a phone from a test
deployment before merging to `main`.

To remove the worker again if needed: ship a `sw.js` that unregisters itself, and delete
the registration in `src/main.tsx`.

### 24. The new features have no owner sign-off and no tester has seen them

**Evidence: process.** Decisions 0017 to 0021 and the offline work (0013) were built in one
night from an open request. Each is its own commit, so any of them can be left out:

| Commit | What |
|---|---|
| `cb27431` | Immediate saves, Retry on a failed first download, streak fix |
| `b3ba0ad` | Daily goal, week strip, Jokers, activity view, two-column Home |
| `21e1b49` | Demo mode (`?demo`) |
| `5deaad2` | Welcome screen |
| `7490f8b` | Tagesquiz and word of the day |
| `89e68e5` | Premium page and feedback link |
| `0ea75cf` | Installable, offline start |
| `14348aa` | Search across lists, spoken words, honest session sizes |
| `7969b34` | Session resume after a reload |

Later commits build on earlier ones (the Tagesquiz card sits in the layout of `b3ba0ad`,
the welcome screen uses its daily goals), so dropping one means a revert on the branch and
a test run, not a skipped merge.

### 25. The Tagesquiz depends on the word order of the lists

**Evidence: from code only.** `quizWords` and `wordOfDay` (`src/engine/daily.ts`) pick from
the first 100 words of A1, A2 and B1 by `order`. While `data/raw` is frozen every install
has the same order. After a rebuild in a new order (item 1), an old install and a new
install get different quizzes on the same day until item 1 is fixed. Since decision 0024 the
picks are per list (`QUIZ_MIX`), so the order inside each list still matters.

### 26. Store, startup and the new screens still have no tests

**Evidence: from code only.** The 9 new engine tests cover the streak, Jokers, the day log,
the review forecast and the Tagesquiz. Nothing tests `init()` (Retry, demo data, Jokers
spent at start), `finishSession`, session resume (`src/play/resume.ts`), or the service
worker. These were checked by hand in the browser on 17 November 2026. See item 14.

### 27. "Say German words aloud" was not listened to

**Evidence: not tested.** With the setting on, a session ran without errors in the browser.
Nobody heard the result: whether the voice cuts itself off between a question and its
feedback, or sounds wrong on a phone, is open.

### 28. The demo mode is reachable on the live site

**Evidence: from code only.** Anyone who adds `?demo` to the URL gets the sample profile
(decision 0021). It uses its own database and unlocks nothing. If the owner prefers it
hidden, make `DEMO` in `src/store/db.ts` depend on `import.meta.env.DEV`; a pitch then
needs a local build.

### 29. Privacy wording for mail contact was not reviewed

**Evidence: process.** The Privacy page gained a section "Writing to us" (legal basis
Art. 6(1)(f) GDPR) for the two mail links of decision 0020, written by Claude. The owner
should read it before it goes live.

### 30. Premium cannot be protected without a backend

**Evidence: by design (decision 0022), attacks recorded in the test report of 28 November
2026.** The signed licence stops a fake flag or a self-made licence. It cannot stop: reading
the premium word lists, which are public JSON in `public/collections/`; rewriting the app's
JavaScript in the developer tools; copying a licence to another browser; or moving the
device clock back to revive an expired licence. The fix belongs to the SaaS phase: accounts,
a server that issues licences, and premium lists served only after the server checks one.

### 31. A shown answer is rejected when typed exactly

**Evidence: measured in the agent test of 28 November 2026.** After a wrong typed answer the
app shows "die Disco, Disko(thek)". Typing exactly that gives "Not quite"; only "die Disco",
"die Disko" or "die Diskothek" count. Same pattern for "der Zentimeter, cm".

### 32. Small findings from the agent tests of 28 November 2026

**Evidence: measured unless marked.**
- "Avg. response -0.0s" after very fast answers: the first animation frame carries a time
  before the timer's start (`src/components/Timer.tsx:33`). Fixed 28 November 2026: the timer
  never reports a negative time.
- A passed Mutprobe shows "0% ready" next to "Best: 20/20".
- A failed Boss shows "+0 XP" and a lower retention with no words of explanation.
- When a subscription runs out, the learner sees the generic Premium notice, not "your plan ended".
- The welcome answers are lost if the page reloads within about a second (settings are debounced).
- Back, theme and pronounce buttons are 32 to 36 px; Settings and Privacy links are 16 to 24 px high.
- On a phone the "Next" button of a learn card ends 10 px inside the home-bar area (emulated).
- On a phone the checkout's expiry, CVC and Pay sit below the keyboard until scrolled (inferred).
- Typo in `data/raw/a1.txt:23`: "appitite" (content is frozen, gotcha 1).

---

## Security

Full attack round on 28 November 2026 (15 attacks, local build, live site and repo). No way
found to run foreign code, reach another site, or get Premium without a valid licence.

- XSS through the URL, search and typed answers: none. No `dangerouslySetInnerHTML`,
  `innerHTML`, `eval` or input-built `RegExp` in `src/`; all text is rendered by React.
- URL input is contained: a broken `%` stays raw (`src/lib/router.ts`), ids read own keys
  only (`wordsOf`), `?profile=` is reduced to word characters, `?look=` accepts two values.
  Prototype pollution through `__proto__`/`constructor` routes: none.
- Content-Security-Policy meta tag since 28 November 2026 (`vite.config.ts`): only the app's
  own files and the hashed theme script run; requests to other hosts are blocked (measured).
- Damaged saved data no longer locks a device out: `loadSnapshot` drops records of the wrong
  shape, and a damaged Joker count is clamped (it used to freeze the start).
- The live site makes requests to `mohsinrobin.github.io` only; it has HTTPS with HSTS and
  no payment code. `npm audit`: 0 vulnerabilities. No secrets in files or history.
- CI: the build job has read access only; only the deploy job may publish to Pages.

Open, low:

- The v2 merge commit `2950a1e` carries the owner's private Gmail as author (public repo).
  Turn on "Keep my email addresses private" in GitHub's email settings before the next
  merge; rewriting history is possible but needs a force push to `main`.
- The live site can be framed by another site (GitHub Pages sends no `X-Frame-Options`, and
  `frame-ancestors` does not work in a meta tag). Low risk while there are no accounts.
- The Premium lock is not a security boundary (items 7 and 30). A hand-made
  `sessionStorage` `ws-run` can even play a Premium level.
- A hand-made `ws-run` with a wrong shape opens the error screen; closing the tab clears it.
- Actions are pinned by major tag (`@v4`), not by commit hash.
- `importBackup` writes unvalidated JSON into storage. It has no caller and is on the
  delete list (item 9).

---

## Fixed

| # | Item | Fixed in | How it was checked |
|---|---|---|---|
| 2 | The last answers were lost when the app closed within half a second | `cb27431` | Browser: an answer followed by a reload 50 ms later was still there. Learning state is written at once; only settings stay debounced and are flushed when the page is hidden. |
| 3 | A failed download on the first visit left the loading screen up forever | `cb27431` | Browser: with the four list files moved away, a first visit showed the message and "Try again"; with the files back, the button loaded all four lists. |
| 4 | No offline support, not installable | `0ea75cf` | Desktop Chromium only, see item 23. |
| 6 | A running session was lost on reload | `7969b34` | Browser: a stage reloaded after 2 of 5 answers continued at the same question and finished with the XP of all five. Stage, review and practice sessions only. |
| 8 | Mutprobe showed a rule that was no longer true | `cb27431` | Text changed to "Tests 1–5 are open in any order". |
| 15 | Streak miscounted around a clock change | `cb27431` | Unit test with the German clock changes of 2026. The old code returned 4 and 2 where 3 is right. |
| 17 | Dashboard counts did not match the session size | `14348aa` | Browser: Daily Review and Custom Practice show the session's size; Daily Review adds the total due. |
