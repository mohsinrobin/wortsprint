# 0003: English meanings and interface only, other languages later

- Status: Built
- Dates: 1 November 2026 (meanings), 3 November 2026 (interface), 14 November 2026 (audience)
- Source: owner's answers

## Context

The first build had a Bengali interface and optional Bengali meanings next to English. The
owner then defined the audience as anyone who struggles with German vocabulary and can read
English.

## Decision

Meanings and interface are English only. More languages will be added later, chosen by
where the users come from.

## Alternatives rejected

- Shipping the Bengali interface now.
- Generating Bengali meanings automatically. The owner said not to do this without asking.

## Why

One language that most learners can read keeps the first product simple. Which language
comes next should follow the real user base, not a guess.

## Consequences

- `init()` forces `uiLang` and `meaningLang` to `en` on every start
  (`src/store/useStore.ts:207`), and Settings has no language picker.
- The Bengali string table (`src/i18n/strings.ts:310`) and Bengali situation templates
  (`src/engine/situations.ts:40`) are unreachable.

## Open point

On 14 November 2026 the owner put the unused Bengali strings and templates on the delete
list (see 0007). Earlier notes said to keep the tables for later languages. Recommended
reading of both: keep the `t('key')` lookup and the `Settings.uiLang` field so a language
can be added as a new table, and delete the Bengali content. Confirm with the owner before
deleting.
