# WortSprint

A German vocabulary trainer for anyone who reads English. Recognize → Recall → Type →
Repeat → Master.

Live: https://mohsinrobin.github.io/wortsprint/

Everything runs in the browser. There is no login, no server and no tracking. Words and
progress are stored on the learner's own device.

## What is in it

- **Four word lists**: A1 (758 words), A2 (671), B1 (1,667) and Extra, which is everything
  beyond B1 (2,799). Together 5,895 words, each with three hand-written real-life
  situations.
- **Levels of 20 words** that mix nouns, verbs, adjectives and adverbs. Each level has six
  stages:
  1. **Learn**: meet the words in groups of five, then a quick check.
  2. **Recognize**: German word, pick the meaning.
  3. **Reverse**: meaning, pick the German word.
  4. **Recall**: type the German word. Nouns need der, die or das.
  5. **Situations**: read a real-life scene and type the word that fits.
  6. **Memory Boss**: a mixed timed test, each word once. Pass with 85% overall and 80% on
     typed answers.
- **Speed Challenge** for each level, with combos and a score.
- **Daily Review, Weak Words and Custom Practice** on the Home screen, driven by spaced
  repetition (reviews after 1, 3, 7, 14, 30 and 60 days).
- **Mutprobe**: 50 fixed hard tests of 20 mixed words. No teaching, no hints, three lives.
- **A daily habit**: a daily XP goal, the week at a glance, a streak, and Jokers that cover
  one missed day. A practice calendar and a forecast of coming reviews.
- **Tagesquiz**: ten questions a day, the same for everyone, with a result to share. Plus a
  word of the day.
- **Welcome screen** for new learners: start at A1, A2 or B1 and pick a daily goal.
- **Search** across all lists, optional spoken words, and sessions that survive a reload.
- **Installable and offline**: add it to the home screen; after one visit it opens without
  internet.
- **Two themes**, Schulheft (school exercise book) and Fahrplan (railway departure board),
  each with light and dark mode.

Levels 1 to 5 of every list and Mutprobe 1 to 5 are free and open in any order. The rest is
marked Premium, which is not on sale yet; `#/premium` shows what it will include. For local
tests, `npm run pay` starts a dummy payment server; a build made after it has a checkout
(test card 4242 4242 4242 4242, see docs/decisions/0022).

## Run it

```bash
npm install
npm run dev        # http://localhost:5173
npm test           # engine unit tests
npm run build      # production build in dist/
```

Add `?profile=name` to the URL to use a separate set of saved data, for example for testing.
Add `?demo` to open the app with a month of sample progress, for a pitch or screenshots.

The service worker runs only in production builds. To try offline start locally:

```bash
npm run build && npm run preview   # http://localhost:4173
```

## Change the word lists

The lists live in `data/raw/*.txt` and the situations in `data/situations/*.json`.

```bash
npm run data         # rebuilds public/collections/*.json
npm run challenges   # rebuilds the Mutprobe lists
```

Read gotcha 1 in [CLAUDE.md](CLAUDE.md) first: content changes do not yet reach people who
already use the app.

## Deploy

Every push to `main` is tested, built and published to GitHub Pages by
`.github/workflows/deploy.yml`. Merging to `main` is deploying to testers.

## More

- [CLAUDE.md](CLAUDE.md): commands, folder map, conventions and gotchas.
- [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md): how the parts connect and what is saved where.
- [docs/decisions/](docs/decisions/README.md): why things are the way they are.
- [docs/WEAKNESSES.md](docs/WEAKNESSES.md): known bugs and gaps, ranked.
- [DESIGN.md](DESIGN.md): the two themes and their rules.
