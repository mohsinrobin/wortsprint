# Architecture

WortSprint is a single-page React app served as static files from GitHub Pages. There is
no server code. Word lists are JSON files next to the app; everything the learner does is
saved in their own browser.

```
BUILD TIME (developer machine)                 RUNTIME (learner's browser)

data/raw/*.txt ──┐                             index.html  (sets theme before first paint)
                 ├─ npm run data ─► public/        │
data/situations ─┘                collections/     ▼
                                  *.json ─fetch─► store/useStore.ts ◄──► store/db.ts ◄──► IndexedDB
                                    │              (Zustand state)       (idb-keyval)
                 npm run challenges │                  ▲      │
                                    ▼                  │      ▼
                          src/data/challenges.json   screens/, play/  ──calls──►  engine/
                          (bundled into the JS)      (React)                      (pure functions)
```

## Build-time data pipeline

| Step | Input | Output | Notes |
|---|---|---|---|
| `npm run data` (`scripts/build-data.mjs`) | `data/raw/{a1,a2,b1,extra}.txt`, `data/situations/<list>-*.json` | `public/collections/<list>.json`, `public/collections/index.json` | Parses with `src/data/parse.ts`, builds ids, orders words, attaches situations, writes a 12-character content hash as `version`. |
| `npm run challenges` (`scripts/build-challenges.mjs`) | `public/collections/*.json` | `src/data/challenges.json` | 50 lists of 20 word ids, seeded, harder by bands of ten. |
| `node scripts/build-data.mjs --jobs` | same as `data` | `data/situation-jobs/<list>-N.json` | Chunks of 400 words (id, de, pos, en) handed to the situation writer. |
| `node scripts/check-situations.mjs <chunk>` | one job chunk and its `data/situations/<chunk>-p*.json` | exit code | Exactly 3 situations per word, 15 to 260 characters, the German answer must not appear. |

Facts about the generated lists:

- **Word id** = `<list>-<pos code>-<slug of lemma>`, for example `a1-n-raum`. A second entry
  with the same id gets `-2` (`scripts/build-data.mjs:66`).
- **Order**: words are grouped by part of speech, each group is shuffled with a seed derived
  from the list id, and the groups are interleaved in proportion, so every 20-word level
  mixes nouns, verbs, adjectives and adverbs (`scripts/build-data.mjs:75`). The shuffle runs
  over the whole list, so adding or removing a word changes the order of all words.
- **Sizes today**: A1 758 words, A2 671, B1 1,667, Extra 2,799. Total 5,895 words in 296
  levels, each word with 3 situations. The four files are 2.5 MB uncompressed.
- Both generated outputs are committed. They rebuild byte-for-byte from `data/` (checked on
  14 November 2026).

## Runtime layers

| Layer | Files | Job | May import |
|---|---|---|---|
| Entry | `index.html`, `src/main.tsx`, `src/App.tsx` | Apply saved theme before paint, mount React inside an error boundary, pick a screen from the route | everything |
| Screens | `src/screens/*` | One file per route; read the store, call engine helpers, start sessions | store, engine, play/configs, components, looks, lib |
| Play | `src/play/Play.tsx`, `SessionRunner.tsx`, `configs.ts`, `speak.ts` | Run one session and show its summary | store, engine, components, lib |
| Looks | `src/looks/*` | The Home hero, Library card and Mutprobe card, drawn once per theme | components, engine types, lib |
| Store | `src/store/useStore.ts`, `db.ts` | App state, startup, saving, session bookkeeping | engine, data/parse |
| Engine | `src/engine/*` | All game rules as pure functions | types, data/parse, `challenges.json` |
| Lib | `src/lib/*` | Hash router, theme, look, `useT`, sound, premium flag, operator details | store (i18n hook only) |

The engine never imports React, the store or browser storage. That is what keeps it testable
with plain `vitest` in a Node environment.

## Startup (`init` in `src/store/useStore.ts:159`)

1. `index.html` reads `ws-theme` and `ws-look` from `localStorage` and sets
   `data-theme` and `data-look` on `<html>` before React loads.
2. `main.tsx` asks the browser for persistent storage (`navigator.storage.persist()`), then
   mounts `<App>` inside `<ErrorBoundary>`.
3. `App` calls `init()` and shows "Loading your vocabulary…" until `ready` is true. If
   `init()` throws (no list could be downloaded on a first visit), it shows a message and a
   "Try again" button that calls `init()` again.
4. `init()` loads a snapshot from IndexedDB and fetches `collections/index.json`.
   - **First visit** (no `collections` key): downloads all four lists in parallel
     (`Promise.allSettled`), saves the ones that arrived and records their `version`. When
     none arrived it saves nothing and throws. A list that failed is fetched on a later
     start by the "missing list" branch.
   - **Later visits**: restores a bundled list that is missing, then for each list whose
     stored `version` differs from the index, downloads it and copies situations onto stored
     words that have none (`mergeBundledSituations`, line 108). Nothing else is updated.
     See WEAKNESSES.md item 1.
   - Refreshes bundled descriptions, merges saved settings over the defaults, forces
     `uiLang` and `meaningLang` to `en`.
   - With `?demo` and an empty profile, fills the demo database with sample progress
     (`src/store/demo.ts`, loaded as its own chunk).
   - Spends Jokers on days missed since the last visit (`applyJokers`), then sets `ready`.
5. `App` shows the welcome screen (`src/screens/Welcome.tsx`) while `settings.onboarded` is
   false and no session was ever finished.
6. In production builds `main.tsx` registers the service worker `sw.js` on `load`.

## Session flow

```
Screen (Dashboard, LevelView, Mutprobe, CollectionView)
  └─ play/configs.ts builds a PlayConfig { title, mode, wordIds, levelKey?, stage?, challenge?, returnTo }
       └─ store.startPlay(config); navigate('/play')
            └─ Play.tsx
                 ├─ stage "learn": shows cards in groups of 5, then a check round per group
                 └─ SessionRunner.tsx (one per run)
                      ├─ engine/session.createSession(...)      queue of { wordId, kind }
                      ├─ engine/questions.buildQuestion(...)    options or typed prompt
                      ├─ components/Timer                       elapsed ms, timeout
                      ├─ engine/answer.checkTyped(...)          verdict for typed answers
                      ├─ store.recordAnswer(wordId, outcome)    engine/srs.applyOutcome, saved per answer
                      └─ engine/session.answerCurrent(...)      re-queues misses and slow answers
                 └─ on finish: engine/session.summarize(history)
                      └─ store.finishSession(...)               level, challenge, profile, badges
                           └─ Summary screen (grade, stamp, next step)
```

`PlayConfig` lives in memory. For `stage` and `ladder` sessions, `Play.tsx` also writes the
config, the Learn position, the history so far and the runner's `SessionState` to
`sessionStorage` (`ws-run`, `src/play/resume.ts`) after every answer and every Learn card.
Reloading `#/play` picks that copy up and continues at the same question. Timed modes
(`boss`, `speed`, `challenge`, `quiz`) are not saved, so a reload goes Home as before.

### Session modes (`src/engine/session.ts`)

| Mode | Used by | Behaviour |
|---|---|---|
| `stage` | Level stages 1 to 5 | One question kind. A miss returns after 3 to 5 other questions, a slow correct answer returns once after 6 to 9. Ends when every word was answered correctly, or after 5 attempts on a word. |
| `ladder` | Daily Review, Weak Words, Custom Practice, "Practice mistakes" | The kind per word comes from its memory (`nextKindFor`). A miss first steps down one kind, then returns in the original kind. |
| `boss` | Stage 6 | Each word once in mixed kinds (reverse, typing, situation), no repeats, timers at 85%. |
| `speed` | Speed Challenge | Each word once plus the level's hardest words again, score with combo multiplier. |
| `challenge` | Mutprobe | Like `boss`, with three lives, Hard timers, strict typo tolerance and no hint. |
| `quiz` | Tagesquiz | The given order (not shuffled), each word once, alternating `meaning` and `reverse`. Timed, no pause. Updates only words met before. |

Question kinds, in the order a word climbs them: `meaning` (German to meaning, 4 choices),
`reverse` (meaning to German, 4 choices), `typing` (type the German word), `situation` (read
a scene, type the word), `speed`.

## Game rules, where they live

| Rule | File | Summary |
|---|---|---|
| Levels | `engine/levels.ts` | 20 words per level by `order`. Six stages: learn, recognize, reverse, recall, situations, boss. A stage opens when the one before is done. |
| Boss and mastery | `engine/levels.ts:93`, `:142` | Boss passes at 85% overall and 80% typing. Mastery also needs every word tested by typing and no weak words. |
| Free tier | `engine/levels.ts:60`, `engine/challenge.ts:32`, `lib/premium.ts` | Levels 1 to 5 and Mutprobe 1 to 5 are open in any order. The rest needs `usePaid()`, which returns `false`. |
| Memory | `engine/srs.ts` | Strength 0 to 100, states new, learning, weak, familiar, strong, mastered. Review intervals 1, 3, 7, 14, 30, 60 days. A miss lowers strength and makes the word due at once. |
| Typed answers | `engine/answer.ts` | Case-insensitive; ae/oe/ue/ss accepted for umlauts and ß; nouns need the right article; another known word with the same main meaning and part of speech counts as right; optional typo tolerance. |
| Letter clue | `engine/clue.ts` | First letter and length, shown when a word the learner knows shares a meaning, and always on Mutprobe situations. |
| Distractors | `engine/questions.ts:43` | Taken from the same list, never share a meaning with the answer, prefer the same part of speech. |
| Situations | `engine/situations.ts` | Rotates through a word's three situations; falls back to templates for words without any. |
| Review selection, streak, XP, badges | `engine/stats.ts` | Due words first, topped up with weak words. |
| Mutprobe | `engine/challenge.ts` | Pass = all 20 answered with fewer than 3 mistakes. Readiness = share of the words that are familiar or better. |
| Daily goal, Jokers, week, forecast | `engine/stats.ts`, `engine/tuning.ts` | XP per local day in `Profile.days`. A Joker covers one missed day; one per 7th streak day, at most 2. Streak steps by calendar day. |
| Tagesquiz, word of the day | `engine/daily.ts` | Seeded by the date from the free levels of A1 to B1, so the same for everyone. First run of a day is scored. |

## Saved data

IndexedDB database `wortsprint` (or `wortsprint-<name>` with `?profile=name`), object store
`kv`, written through `src/store/db.ts`:

| Key | Value | Written |
|---|---|---|
| `collections` | `Collection[]` | at install |
| `words:<listId>` | `Word[]` for one list | at install and on bundle version change |
| `bundleVersions` | `{ listId: version }` | every start |
| `progress` | `{ wordId: WordProgress }` | after each answer, at once |
| `levels` | `{ "listId:levelIndex": LevelProgress }` | after each session, at once |
| `challenges` | `{ "index": ChallengeResult }` | after each Mutprobe run, at once |
| `profile` | XP, practice days, XP per day, Jokers, covered days, badges, recent sessions, latest Tagesquiz | after each session and when Jokers are spent at start, at once |
| `settings` | `Settings` (including `dailyGoal`, `onboarded`, `startList`, `speakWords`) | on change, debounced 400 ms, flushed on `visibilitychange` (hidden) and `pagehide` |

`sessionStorage`: `ws-run`, the running stage or review session (see Session flow).

The demo database is `wortsprint-demo`, opened by `?demo`.

`localStorage`: `ws-theme` (`light`, `dark`, or absent for "same as device") and `ws-look`
(`heft` or `bahn`). They are in `localStorage` so `index.html` can read them synchronously.

"Reset progress" in Settings clears `progress`, `levels`, `challenges` and `profile`. Words
and settings stay.

## Routes (`src/lib/router.ts`, `src/App.tsx:45`)

The router reads `location.hash`. Hash routing works on GitHub Pages without server
rewrites, and `base: './'` in `vite.config.ts` lets the build run under any repo path.

| Hash | Screen |
|---|---|
| `#/` | `Dashboard` |
| `#/library` | `Library` |
| `#/c/<listId>` | `CollectionView` (levels and word list) |
| `#/c/<listId>/l/<index>` | `LevelView` |
| `#/mutprobe`, `#/mutprobe/<index>` | `MutprobeList`, `MutprobeDetail` |
| `#/play` | `Play` (no top bar or bottom nav) |
| `#/settings`, `#/privacy` | `SettingsScreen`, `PrivacyPage` |
| `#/premium` | `PremiumPage` (Free and Premium side by side, mail link) |

Query parameters: `?profile=<name>` (separate database), `?demo` (database `wortsprint-demo`
with sample progress), `?look=heft|bahn` (sets the theme).

## Themes

Two independent switches on `<html>`: `data-look` (`heft` = Schulheft, `bahn` = Fahrplan) and
`data-theme` (`light`, `dark`). `src/index.css` defines one palette of CSS variables per
combination; `tailwind.config.js` maps colour names to those variables. `src/lib/look.ts`
and `src/lib/theme.ts` expose the current values to React through `useSyncExternalStore`.
Details and rules are in `DESIGN.md`.

## Network and third parties

- Same-origin `fetch` of `collections/index.json` on every start and of the list files when
  needed. Nothing else is requested.
- Fonts are bundled (`src/fonts.ts`). Sounds are synthesised with WebAudio (`src/lib/sfx.ts`).
- Pronunciation uses the browser's `speechSynthesis` and prefers an on-device German voice
  (`src/play/speak.ts`).
- The share buttons (Mutprobe, Tagesquiz) use `navigator.share` or the clipboard.
- "Send feedback" and "Tell me when it is ready" are `mailto:` links; the app sends nothing.
- Service worker (`src/sw.js`, production only): precaches the page, scripts, styles, icons
  and Latin fonts of the build (about 1 MB). The page is network-first with a 3 s fallback
  to the cache; build files are cache-first. Requests under `collections/` bypass it, so
  word lists still come only from the network and IndexedDB.

## Deploy and tests

- `.github/workflows/deploy.yml`: on push to `main`, Node 22, `npm ci`, `npm test`,
  `npm run build`, upload `dist/` to GitHub Pages.
- `npm run build` also writes `dist/sw.js` from `src/sw.js` with this build's file list (a
  small plugin in `vite.config.ts`). Try the worker locally with `npm run preview` (launch
  config `wortsprint-preview`, port 4173).
- Tests: 48 cases in `src/engine/engine.test.ts` covering parsing, answer checking, spaced
  repetition, the session scheduler, levels and mastery, questions, stats, the streak across
  clock changes, Jokers and the day log, the review forecast, the Tagesquiz, Mutprobe and
  the letter clue. The store, startup, saving, session resume, the service worker and all
  React components have no tests.
