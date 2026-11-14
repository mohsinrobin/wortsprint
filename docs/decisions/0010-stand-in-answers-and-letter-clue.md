# 0010: Accept a fitting other word, and show a letter clue when words overlap

- Status: Built
- Date: 4 November 2026 (commit `79f796e`)
- Source: owner's concern, design agreed in that session

## Context

Once questions draw on several lists, more than one German word can fit a meaning or a
situation. "billig" and "günstig" both mean cheap. Marking a correct German word as wrong
is unfair.

## Decision

- A typed answer is checked against every word in the app. Another word counts as right
  when it has the same part of speech and shares a main meaning with the asked word. A main
  meaning is one of the first two listed for each word.
- A stand-in answer does not change the memory of the asked word, because it says nothing
  about that word.
- Any other real word from the lists is wrong, even if it is one letter away from the
  answer.
- When a word the learner already knows shares any meaning with the asked word, the
  question shows a letter clue: the first letter and one mark per letter.
- Pronouns and "other" words never stand in for each other. They overlap by grammar, not by
  meaning.

## Alternatives rejected

- Only the exact word counts.
- Any shared meaning counts. Too loose: "Anruf" and "Forderung" can both mean "call".

## Why

The owner worried that several words can fit one situation once lists are mixed. Accepting
real synonyms removes the unfair misses; the clue tells the learner which word is wanted
without giving it away.

## In the code

`canStandIn` and `mightConfuse` in `src/engine/answer.ts:93` to `:106`, the check order in
`checkTyped` (`:115`), `src/engine/clue.ts`, and `src/play/SessionRunner.tsx:115` and `:217`.
