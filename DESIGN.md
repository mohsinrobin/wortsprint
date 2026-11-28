# WortSprint design

The app has two themes. The learner picks one in Settings, and the choice is saved per device (`src/lib/look.ts`). Each theme is a complete world with its own fonts, palette, Home hero, Library cards, logo and Learn card. The game screens share one layout and take their colours and type from the theme.

- **Schulheft** (default): a German school exercise book that a teacher has marked. The learner writes in royal-blue fountain-pen ink, and the teacher corrects in red and green pen.
- **Fahrplan**: a German railway station. Navy departure boards, signal yellow and condensed DIN-style type. The level is the destination, the stage is the platform ("Gleis"), and the six stages are the stops on the line. There is no handwriting in this theme.

Theme-specific pieces live in `src/looks/`. Palettes live in `src/index.css`.

## Palettes

Light and dark are a second switch, independent of the theme: Light, Dark or Same as device (`src/lib/theme.ts`). That gives four palettes. All four use the same colour names. Each colour is a CSS variable in `src/index.css`, and `tailwind.config.js` maps the names onto those variables. A small script in `index.html` applies theme and mode before the first paint, so the page never flashes the wrong one.

| Palette | Selector in `src/index.css` | Picture |
|---|---|---|
| Schulheft light | `:root` | Grey-white recycled paper (Umweltpapier) with a 5 mm grid. It glares less than pure white. Ink is deep blue-grey, not black. |
| Schulheft dark | `:root[data-theme='dark']` | A black-paper notebook under a desk lamp. Warm near-black paper, cream ink, gel-pen colours that glow, cloth-bound covers, a faint warm glow from the top over a barely visible grid. |
| Fahrplan light | `:root[data-look='bahn']` | Cool grey platform, white cards, no grid, sharper corners (4 px, Schulheft has 8 px). |
| Fahrplan dark | `:root[data-look='bahn'][data-theme='dark']` | A station after dark. Graphite surfaces, so the navy departure board is the one lit object. Signal yellow and bright S-Bahn line colours carry the accent. A cool glow from above, no grid. |

Rules:

- Never hard-code a colour. Add a variable to all four palettes. Existing exceptions: the two theme swatches in Settings (each must show its own theme whatever is active), the dark text on yellow covers, and the browser `theme-color` set in `index.html`.
- In dark Fahrplan only the Home board and the Mutprobe card glow. They carry the class `board-glow`; other elements on `bg-board` stay flat.
- The yellow cover and the yellow line badge keep dark text in light and dark mode (`src/looks/CollectionCard.tsx:19`).
- In dark mode the primary button and the exercise-book covers get a soft sheen, so they read as lit and not flat.

## Schulheft world

- **Paper:** 5 mm squared paper (Rechenkästchen) covers the page background. Cards are sheets on top of it, with a soft real shadow.
- **Ink:** `blue` (Königsblau) is used for the learner's writing and for primary actions.
- **Teacher's pens:** `pen` marks corrections, grades and the Boss stage. `ok` is the green tick.
- **Highlighter:** `marker`, used only for hints and the Speed challenge.
- **Text:** `ink` for body text, `pencil` for secondary text. Never use grey on coloured fills.
- **Articles:** `der`, `die` and `das` have their own colours, deliberately not the correction red or green.

## Fahrplan world

- **Board:** `board` (navy) with `boardink` text and `signal` (yellow) for the one thing that matters: the platform number, the primary button.
- **Home hero:** a departure board. "Abfahrt" and the current time on top, the level as the destination, "über" followed by the first words, the stage number in a yellow "Gleis" box, six stops on a line.
- **Library:** each list is a line on the network map with a coloured line badge.
- **Learn card:** the word on a station sign, the meaning on the timetable below.

## Type

- **Jost** (Schulheft): all interface text and German words. It is the free version of Futura (Paul Renner, Germany, 1927), the geometric type of German primers and Bauhaus print.
- **Caveat** (Schulheft): everything handwritten: answers, grades, tallies, counts, labels like "noun". It writes a flagged 1 and a crossed 7, as German handwriting does.
- **Barlow Semi Condensed** (Fahrplan): everything. The `hand` class maps to the same face, so Fahrplan has no handwriting.
- Fonts are bundled with the app (`src/fonts.ts`), never loaded from a font service.
- No uppercase tracking labels, and no small label above a heading.

## Signature moment

Correcting a typed answer: the learner's ink gets a red line struck through it, and the right answer is written beneath it in red. Pen strokes draw themselves (`src/components/marks.tsx`, using Motion). Everything else stays still or uses a short fade.

## Recurring objects

- **Grades:** German grades 1–6 (`gradeFor`), circled in red. The dashboard shows them as a report card (Zeugnis).
- **Player rank:** called "Klasse", shown in the top bar.
- **Combo:** shown as a Strichliste of tally marks in groups of five.
- **Learn cards:** in Schulheft a Karteikarte, an index card with a red header rule and ruled lines.
- **Collections:** in Schulheft exercise books with a coloured cover and a white name label.
- **Boss and Mutprobe result:** a rubber stamp ("Bestanden!" / "Nochmal!"). Confetti only when the Boss or a Mutprobe is passed, or a session earns grade 1.
- **Premium:** a gold sparkle marks levels and Mutproben that need Premium. Opening one shows a short "coming soon" notice, never a dead end.
- **Icons:** Phosphor only. Never emoji.

## Home screen

- On phones Home opens with the day card: a ring for today's XP against the daily goal, the
  week from Mo to So as boxes that get a blue tick, and one sentence about the streak and
  Jokers. On wide screens (`lg`) it moves to a side column with the Tagesquiz and the word
  of the day under it. The same card closes every session.
- The hero shows the next thing to do: the level, "Stage n of 6" and one button that names the stage.
  It stays the only primary button on Home; the Tagesquiz buttons are ghost buttons.
- "Today" lists only what can be played right now (Daily Review, Weak Words, Custom Practice). When nothing is playable it shows one short line that says when the next review is.
- Daily Review and Custom Practice show the number of questions the session will ask.
- Statistics sit in a folded "Your progress" section, so the first screen stays about what to do next. The memory map leads with words learned this week, the current level and the next review.
  It also holds a 15-week practice calendar (light blue practised, blue goal reached, gold
  Joker) and a bar chart of reviews over the next 7 days.

## Welcome, Tagesquiz, Premium

- **Welcome screen**: one page, headline "German words that stay.", two choices drawn as
  tappable cards (start list with the level in handwriting, daily goal), one primary button.
- **Tagesquiz**: the title in handwriting; the result is a row of small boxes with a green
  tick or red cross, the same pen marks as everywhere else. The shared text uses coloured
  squares, the one place with emoji, because it leaves the app.
- **Joker**: Phosphor `Cards` icon in gold.
- **Premium page**: two cards, Free and Premium; Premium has a gold border and sparkle.
  No price until one is set.
- **App icon**: a white W on Königsblau with a yellow highlighter stroke under it
  (`public/icons/icon.svg`). Rendered to PNG with `sips`.

## Game screens on a phone

While the answer field has focus on a touch device, typed questions switch to a compact layout: aligned to the top, smaller situation text, and the Check button joins the ä ö ü ß row. The page scrolls so the question and the answer line both fit above the keyboard (`src/play/SessionRunner.tsx:137`).

## Sound and touch

Sounds are soft mallet tones for right answers and a pen scratch for corrections. Learn cards make a paper flip, and the timer ticks like wood (`src/lib/sfx.ts`). Phones that support it give a light vibration on right and wrong answers.

## Accessibility

- Answer feedback is announced to screen readers through a live region. Decorative pictures of facts that are also in text (stage dots, the memory bar) are hidden from them.
- Motion follows the device's reduced-motion setting, and confetti is skipped.
- Every colour pair has to stay readable in all four palettes. Check new UI in each.

## Mutprobe

The challenge section ("test of courage"), labelled "Mutprobe · Challenge": 50 fixed hard-mode tests of 20 words, mixed from A1 up to Extra as the numbers rise. No learning step, no hints, Hard timers, three lives. Mutprobe 1 to 5 are free and open in any order; 6 and up are Premium. A "Ready" meter shows how many of the words the learner knows; below 60% it warns but never locks. In Schulheft it is an exam sheet in red ink; in Fahrplan an express line on the departure board.

Typed answers are checked against every word: another word with the same main meaning and part of speech counts as right ("billig" for "günstig"). When a word the learner knows shares a meaning, a letter clue ("g _ _ _ _ _ _ (7)") shows which word is wanted. Mutprobe situation questions always show the clue.
