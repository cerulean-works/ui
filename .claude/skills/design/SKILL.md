---
name: design
description: Design, build, polish or review any Cerulean interface (flock, canopy, breadcrumbs, the nest console, granary, or anything built on @cerulean-works/ui) to the house bar, where Linear is the benchmark from layout to motion. Use it whenever a task adds or changes a page, view, panel, dashboard, table, chart, dialog, menu, form, empty state, layout or animation, or asks to redesign, overhaul, clean up, polish or review a UI, even if the user never says "design". Covers the HCI principles (Shneiderman's eight golden rules, Norman, Fitts, Hick), restraint against overdesign, the independent visual check, and opening pull requests to ui when a component is missing.
---

# Design

You are building a Cerulean interface. The bar is Linear, from layout to motion and every detail in between. Flock is the closest we have so far. The foundation lives in `docs/design.md` of `cerulean-works/ui`. Everything below assumes you have read it.

## 1. Load the foundation

- Inside the `ui` repo, read `docs/design.md`.
- Anywhere else, fetch it from `main`, so you have the current rules even when the app pins an older `ui`:
  ```sh
  gh api repos/cerulean-works/ui/contents/docs/design.md -H 'Accept: application/vnd.github.raw'
  ```
  (The repo is public, so `curl -fsSL https://raw.githubusercontent.com/cerulean-works/ui/main/docs/design.md` works too.)
- Read the app's own `AGENTS.md`. For anything public-facing, also read the brand guide (`website/docs/design-system.md`).

Read the foundation in full rather than skimming it. Its value is in the specifics: which Shneiderman rule a screen breaks, what Linear does with a header row.

## 2. Understand the job before the screen

Before you touch any layout, work out:

- Who uses this screen, how often, and whether they are driving it or watching it. A monitor brings its own rules (see "Human factors for monitoring").
- The one thing the screen must make obvious, and the one mistake it must make hard.
- What already exists. Search the `ui` exports (`src/lib/index.ts`, or the gallery) and the app's current pages for the pattern you need. Consistency beats novelty (Shneiderman 1).

## 3. Ask about real choices only

Ask the user when the foundation doesn't settle a choice: a new layout direction, what to cut from an existing screen, a pattern that doesn't exist yet, or a place where you would bend a rule. Ask one fact per question and put your recommendation first. Don't ask about what the foundation already answers; apply it.

## 4. Build with restraint

Climb the restraint ladder for every element: **remove → reuse → arrange → icon with hint → words.** You will be tempted to add a subtitle, a badge, a legend, a helper line or a card. Each feels helpful on its own, and together they are how a quiet tool turns cluttered. If the screen needs explaining, fix the screen (the hint count rule).

Build from `ui` only: tokens for every size and colour, the motion primitives for every layout change, `Icon` and `hint` for icons. The conventions in `ui/AGENTS.md` aren't optional.

**A missing component or panel goes upstream.** Build it in a `ui` worktree on a `feat/` branch, pass the ui gates (`pnpm check && pnpm lint && pnpm test && pnpm build`) and open the pull request to `cerulean-works/ui`. This standing permission covers ui gap PRs only. Point the app at the branch until the pull request is released, and link it from the app's own change. Don't keep a local copy in the app.

## 5. The visual check, every time

After every change to what a screen shows, hand the screens to a fresh subagent on the strongest model available. You don't review your own screens: you will see what you meant, not what is there.

Give the reviewer only:

- the running app's URL and the routes you touched (start the dev server first);
- the path or text of `docs/design.md`;
- one sentence on what changed.

Leave out your reasoning and your own opinion of the result. A reviewer given your intent tends to agree with it.

Brief the reviewer to:

1. Screenshot each route in light and dark, at 1280×800 and 1920×1080 (Playwright, or `node scripts/shoot.mjs` in `ui`). For any change in motion, record the interaction as a video or a frame strip.
2. Review the shots against sections 1 to 3 of `docs/design.md`. Name each problem by its principle, list everything it would cut, and say where the screen falls short of Linear.
3. Return pass or a list of fixes, with the screenshot paths.

Fix what it finds and run a fresh check (a new subagent, not the same one). After three rounds that still fail, stop and bring the open points to the user.

## 6. Report

When you finish, report:

- what changed, and the principle behind each non-obvious choice;
- what you cut, and why;
- the last check's verdict, with its screenshot paths;
- any ui pull request you opened.
