# 0006: Two themes, Schulheft and Fahrplan

- Status: Built
- Date: 3 November 2026; dark mode redesigned 4 November 2026
- Source: owner's choices during the redesign

## Context

The MVP had one neutral look. During the redesign several directions were built and tried.

## Decision

The learner chooses between two complete themes in Settings, each with a light and a dark
mode:

- **Schulheft** (default): a German school exercise book marked by a teacher.
- **Fahrplan**: a German railway station with departure boards.

## Alternatives rejected

- A playful direction and a Bauhaus direction, rejected when Schulheft was picked.
- Gelbes Heft and Igel, built as further themes and then dropped.
- A single theme.

## Why

Not recorded beyond the owner's preference after seeing the options. Ask before adding or
removing a theme.

## Consequences

- Every visual change has to work in four palettes.
- Theme-specific markup lives in `src/looks/`.
- The logo is marked to be revisited later.

## In the code

`src/lib/look.ts`, `src/lib/theme.ts`, `src/index.css:7` to `:160`, `src/looks/`, and the
rules in `DESIGN.md`.
