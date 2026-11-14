# 0002: A noun typed without the right article is wrong

- Status: Built
- Date: 1 November 2026
- Source: owner's answer to the setup questions

## Context

Typed questions ask for the German word. For nouns, the app had to decide whether "Apfel"
is enough or whether "der Apfel" is required.

## Decision

Nouns need der, die or das. A missing or wrong article makes the answer wrong, and the
feedback says which of the two happened. Typo tolerance never forgives the article.

## Alternatives rejected

- Accepting the noun alone.
- Counting a wrong article as a smaller mistake.

## Why

The owner wants recall trained hard and close to real use, where a noun without its gender
is only half known.

## How to apply

Keep article checking strict. Ask the owner before loosening it in any mode.

## In the code

`src/engine/answer.ts:126` (right word, wrong or missing article) and `:144` (typo with the
wrong article). The prompt changes to "type with article" in `src/play/SessionRunner.tsx:346`.
