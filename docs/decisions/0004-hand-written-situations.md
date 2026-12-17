# 0004: Three hand-written situations for every bundled word

- Status: Built
- Date: 1 November 2026; authorship confirmed 14 November 2026
- Source: owner's answers

## Context

The "Situations" stage shows a short real-life scene and asks for the German word that
fits. The scenes could come from templates ("You need the word for '…'") or be written one
by one.

## Decision

Every bundled word has exactly three situations in English, written individually. Claude
Opus 5.5 wrote all 17,685 of them in chunks of 400 words. Templates
(`src/engine/situations.ts`) are a fallback for a word that has none.

## Alternatives rejected

- Templates for all words. They only restate the meaning and do not train recall from
  context.

## Why

The owner wants recall trained close to real life and accepted a much longer build for the
quality.

## Rules that exist today

Only what `scripts/check-situations.mjs` enforces:

- exactly 3 per word,
- 15 to 260 characters each,
- the German answer (any listed form of at least 3 letters) must not appear in the text.

No fuller written rule set exists. The owner reports that some situations are hard to
understand and allows them to be polished (WEAKNESSES.md item 10). When that pass happens,
write the rules it uses into this file.

## Review rules (15 December 2026)

Used for the review of levels 1 to 5 of every list (400 words, 1,200 situations). A
situation is changed only when it breaks one of these:

- **It points to this word.** Someone who knows the word types this answer, not a more
  natural German word ("free space for desks" is Platz, not Raum; "must" is müssen, not
  sollen), not the noun when a verb or adjective is asked, and not a form that is not
  accepted (Bäckerei for Bäcker, Belgien for belgisch).
- **It tests a meaning in the word's meaning list**, and a neutral scene does not ask for a
  vulgar word.
- **A beginner can read it**: plain English, one scene in one or two sentences, an optional
  short question; no tangled clauses or rare idioms.
- Giving the English meaning outright is allowed. Style preferences are not a reason.

Method: four reviewers (Claude Sonnet 5.5, one per list) read every situation and proposed
replacements; each was checked by hand against the word's other two situations, and
mechanically (15 to 260 characters, answer not in the text, unchanged order). 23 of 1,200
were changed. The same review then covered all of A1 (levels 6 to 38, 658 words, five
reviewers): 72 of 1,974 changed. Then all of A2 (levels 6 to 34, 571 words, four
reviewers): 80 of 1,713 changed, plus 4 earlier rewrites repaired. Then all of B1
(levels 6 to 84, 1,567 words, eight reviewers): 224 of 4,701 changed. Then all of Extra
(levels 6 to 140, 2,698 words, eleven reviewers): 306 of 8,094 changed. Every list is now
reviewed once.

The 1,000 Mutprobe words then had a second, stricter pass (five reviewers), because there a
miss costs one of three lives: 136 more changed. That pass also flagged a scene where
another word with the same first letter and length fits (streng for strikt, berühmt for
bekannt), since the letter clue does not help there. In total 838 situations differ from
the first version.

Two more rules came out of the A1 pass: the scene must not point to a plural or an
inflected form that is not accepted (Haare, Sprachen, seinen, ihre), and not to a related
word next to the answer (Wiederhören for Wiedersehen, Durchsage for Ansage, Gleis for
Bahnsteig, Geburtsdatum for Geburtstag). A gap inside a phrase forces an ending ("a ...
apple", "Sehr ... Herr") and the checker marks halben or geehrter wrong, so the gap must
take the bare form ("Es ist ... acht", "Sehr ...!").

## In the code

`data/situations/<chunk>-p<n>.json` (id to three strings), merged by `scripts/build-data.mjs:80`,
rotated per attempt by `pickSituation` in `src/engine/situations.ts:72`.
