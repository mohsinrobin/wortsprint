# Weaknesses

Bugs, risks and debt, ranked by priority. Written 14 November 2026 against commit `2953eb3`.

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
| 2 | The last answers are lost when the app closes within half a second | P1 | Confirmed in browser |
| 3 | A failed download on the first visit leaves the loading screen up forever | P1 | Confirmed in browser |
| 4 | No offline support, not installable | P1 | Confirmed in browser |
| 5 | Progress can disappear and cannot be recovered | P1 | From code only |
| 6 | A running session is lost on reload | P2 | Confirmed in browser |
| 7 | Premium lock is client-side; every word is downloaded and public | P2 | Confirmed in browser |
| 8 | Mutprobe shows a rule that is no longer true | P2 | From code only |
| 9 | Dead code the owner wants deleted | P2 | From code only |
| 10 | Some situations are hard to understand | P2 | Owner report |
| 11 | No feedback channel; tester reports are not tracked | P2 | Process |
| 12 | No ESLint or Prettier; stale `eslint-disable` comments | P2 | From code only |
| 13 | Tuning values are scattered | P2 | From code only |
| 14 | Only the engine is tested; CI does not check generated files | P2 | From code only |
| 15 | Streak miscounts around a clock change | P3 | From code only |
| 16 | Dashboard recomputes all statistics on every render | P3 | From code only |
| 17 | Dashboard counts do not match the session size | P3 | From code only |
| 18 | English text outside the string table | P3 | From code only |
| 19 | Vibration ignores the sound switch | P3 | From code only |
| 20 | The always-on situation hint gives full credit | P3 | From code only |
| 21 | One 540 kB JavaScript chunk | P3 | Build output |
| 22 | Small code smells | P3 | From code only |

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

### 2. The last answers are lost when the app closes within half a second

**Evidence: confirmed in browser.** An answer recorded 100 ms before a reload was gone after
the reload. The same answer followed by a 1.5 s wait was kept.

Where: `src/store/useStore.ts:102` (`debounce`), `:136` (progress, 600 ms), `:137` to `:140`
(levels, challenges, settings, profile, 400 ms). Nothing flushes pending writes when the
page is hidden or closed.

Impact: on a phone, people finish a session and switch away at once. The final answer of a
session, a passed Boss or a passed Mutprobe can be lost, because `finishSession` also saves
through the debounce (`:373`).

Proposed fix: write `levels`, `challenges` and `profile` immediately in `finishSession`, and
flush all pending debounced writes on `visibilitychange` (hidden) and `pagehide`.

### 3. A failed download on the first visit leaves the loading screen up forever

**Evidence: confirmed in browser**, with the download of `a1.json` made to fail. `init()`
rejected with "Failed to fetch", `ready` stayed `false`, and the screen showed only the logo
and "Loading your vocabulary…" with no message and no button. A manual reload with a working
network recovered.

Where: `src/store/useStore.ts:168` (`Promise.all` rejects if any one list fails),
`src/App.tsx:27` (the error is only logged), `src/App.tsx:34` (the loading screen has no
error state).

Related, also confirmed: when `collections/index.json` fails on a first visit, the app
starts with an empty Library and saves that empty state (`src/store/useStore.ts:164`,
`src/store/useStore.ts:175`). The lists come
back on the next start with a working network.

Proposed fix: keep an `initError` in the store, show a short message with a Retry button,
and install the lists that did load (`Promise.allSettled`).

### 4. No offline support, not installable

**Evidence: confirmed in browser.** `navigator.serviceWorker.getRegistrations()` returned
none and the page has no `<link rel="manifest">`.

Intended behaviour (decision 0013): installable on Android and iPhone, opens without
internet.

What is missing:

- **Web app manifest**: name, short name, `start_url` and `scope` that work under the
  `/wortsprint/` path, `display: standalone`, theme and background colours, icons at 192 and
  512 px plus a maskable one, and an `apple-touch-icon`. Today the only icon is an inline SVG
  favicon (`index.html:26`).
- **Service worker** that precaches the app shell (HTML, hashed JS and CSS, the font files in
  use). `vite-plugin-pwa` generates this from the build output.
- **Caching strategy for data**: `collections/index.json` network-first with the cache as
  fallback; the list files cache-first, keyed by the version in the index. The lists are
  already copied into IndexedDB, so they are only needed from the network on install and on
  a version change.
- **Update flow**: a new service worker should take over on the next start, never in the
  middle of a session.
- **Start without network**: fix item 3 first, so a failed fetch cannot hang the start.

Interaction with item 1: a service worker that serves a cached `index.json` would hide
every content update, and a cache on top of today's partial merge adds a second place where
old content sticks. Build item 1 first, then this.

To verify on a phone: on iPhone, an app added to the Home Screen may get its own storage,
separate from Safari. If so, a tester who installs it starts from zero. That makes item 5
more pressing.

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

Not decided: whether recovery matters before accounts exist (decision 0016). Options, from
small to large: tell the learner in Settings that progress lives on this device only; a
"Move my progress" export and import in Settings; accounts with sync in the SaaS phase.

---

## P2

### 6. A running session is lost on reload

**Evidence: confirmed in browser.** A Learn stage was started, the page was reloaded at
`#/play`, and the app went to Home with `play` set to `null`.

Where: the `PlayConfig` is in memory only (`src/store/useStore.ts:379`), the session state
is React state (`src/play/SessionRunner.tsx:66`), and `src/play/Play.tsx:35` redirects when
no config exists. Answers already given are kept per word; the stage result is not.

Impact: phones discard background tabs. A learner who answers a message mid-stage can come
back to Home and has to redo the stage.

Proposed fix: `SessionState` is plain data. Save the config and state after each answer and
offer "Continue" on return.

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

### 8. Mutprobe shows a rule that is no longer true

**Evidence: from code only.** `src/i18n/strings.ts:282` says "Pass one to open the next".
It is one of the four rules on the Mutprobe pages (`src/screens/Mutprobe.tsx:156`). Since
commit `d5586c2`, Mutprobe 1 to 5 are open in any order. `DESIGN.md` and the README had the
same stale claim and were corrected on 14 November 2026.

Proposed fix: change the text to say that 1 to 5 are open and later ones need the ones
before.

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

### 11. No feedback channel; tester reports are not tracked

**Evidence: process.** No feedback channel exists and tester reports are not tracked. The
owner has no list of what testers said. The fixes of 4 to 8 November 2026 (keyboard covering
the question, Enter skipping the feedback, the level title wrapping at 360 px) are visible
only in commit messages.

Suggested lightweight setup, in order of effort:

1. **A log in the repo**: `docs/FEEDBACK.md`, one line per report with date, tester, device,
   what happened, and status. Write it down right after talking to a tester.
2. **GitHub Issues** with a `tester-report` label once reports become frequent. The repo is
   public, so leave names out.
3. **A "Send feedback" link in Settings** that opens the learner's mail app with the public
   contact address and a prefilled subject containing the app version and current screen.
   It needs no backend and no third party, so the Privacy page stays true. A form service
   would add a third party and need a Privacy update.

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

### 15. Streak miscounts around a clock change

**From code only.** `src/engine/stats.ts:11` walks back in steps of 86,400,000 ms and
converts each step to a local date. On the 25-hour day in autumn, a step taken late in the
evening lands on the same date twice and the streak counts one day too many. On the 23-hour
day in spring, a step taken just after midnight skips a date and the streak breaks. Fix:
step by calendar day (`setDate(getDate() - 1)`).

### 16. Dashboard recomputes all statistics on every render

**From code only.** `src/screens/Dashboard.tsx:43` reads `Date.now()` during render and uses
it as a dependency of three `useMemo` calls (`:46`, `:50`, `:52`), so none of them ever
reuses a result. Each render walks all 5,895 words several times and sorts the due and weak
lists. Fix: round `now` to the minute, or keep it in state.

### 17. Dashboard counts do not match the session size

**From code only.** Daily Review shows every due word (`src/screens/Dashboard.tsx:111`) but
the session holds at most `reviewSize` words (25 by default). Custom Practice shows all
words of played levels (`:118`) and plays the weakest `reviewSize`. A learner who sees 120
and gets 25 questions may think something broke.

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

---

## Security

No serious issue found. Checked on 14 November 2026:

- `npm audit`: 0 vulnerabilities.
- No `dangerouslySetInnerHTML`, `innerHTML` or `eval` in `src/`. All text is rendered by
  React.
- URL input is contained: a broken `%` in the hash is kept raw (`src/lib/router.ts:9`),
  collection ids from the URL read own keys only (`src/store/useStore.ts:434`), `?profile=`
  is reduced to word characters (`src/store/db.ts:9`), `?look=` accepts two values.
- No secrets in the repo. The only personal data is the operator's name and public email in
  `src/lib/legal.ts`, published on purpose (decision 0011).
- No third-party requests at runtime.

Minor points:

- The Premium lock is not a security boundary (item 7).
- `.github/workflows/deploy.yml` pins actions by major tag (`@v4`), not by commit hash. The
  workflow has only the permissions Pages needs.
- GitHub Pages cannot send a Content-Security-Policy header. A `<meta>` policy is possible
  but the inline theme script in `index.html` would need a hash.
- `importBackup` writes unvalidated JSON into storage (`src/store/useStore.ts:407`). It has
  no caller and is on the delete list (item 9).
