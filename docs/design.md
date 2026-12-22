# Designing Cerulean interfaces

This is the foundation every Cerulean interface is built on: flock, canopy, breadcrumbs, the nest console, granary and whatever comes next. It is written for the people and agents who build them. Read it before you design or change a screen, and check your work against it before you call it done.

Three layers stay separate:

| Layer      | Question it answers                                       | Where it lives                                                                                                                                                                            |
| ---------- | --------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Brand      | What Cerulean looks like: logo, photographs, type, colour | [`website/docs/design-system.md`](https://github.com/cerulean-works/website/blob/main/docs/design-system.md), assets in [`cerulean-works/brand`](https://github.com/cerulean-works/brand) |
| System     | Which tokens, components and motion an app uses           | this package, `@cerulean-works/ui` (see `AGENTS.md`)                                                                                                                                      |
| Principles | How to decide what to build, and when to stop             | this document                                                                                                                                                                             |

The system tells you _what to build with_. This document tells you _what to build_.

## 1. The benchmark is Linear

Linear is the bar for everything from layout to motion and every detail in between. When a choice is open, ask what Linear does and why. Flock is the closest we have come so far, so it is the in-house reference, but it still falls short of Linear on motion and smoothness.

What that means in practice:

**Structure**

- Scope the chrome first (sidebar, header, view bar, panels). Page content comes after and inherits it.
- Two planes: the sidebar is the base surface and the content is the plane lifted above it. Panels inside the content are the same plane, divided by a rule. Menus and dialogs lift once more.
- Build layers from surface steps and rules, never from boxes. Linear's early concept boxed every pane, and the version it shipped removed the boxes.
- One header row per pane, 44px (Linear measures 44). The breadcrumb, view tabs and quiet controls all share its centre line, and the page title is the last crumb.
- Two shared chromes: a Sidebar for apps with many places (Flock, Nest) and a BottomBar for dashboard-style apps (Granary, Breadcrumbs). Both reach the same palette.
- One alignment grid: one left edge for icons and labels, one icon size and stroke, with counts and metadata aligned right.
- Icon sizes: 16px in nav rows, 14px in 28px controls; 12px never in a control (only beside small text).

**Density and type**

- Dense, like Linear: 13px body text, controls 28 to 32px tall, data rows around 36px.
- The body text is near-full ink. Secondary lines are muted and one size smaller. Icons sit slightly quieter than the text beside them.
- Greys are neutral. The accent appears only where it carries meaning: the selection, the active state, links and focus.

**Behaviour**

- Opinionated: the tool decides how the work is done. A field stays hidden until it has a value, and one person is responsible for a thing.
- Small inputs for short, frequent writing. A note on a run should feel like a comment, not a document.
- Every icon-only button has a hint. The first hover waits; moving on to the next hint is instant.
- A picker opens with its filter focused and selected items on top. An item toggled while the picker is open stays where it is until the picker reopens.
- Submenus keep a safe triangle, so a diagonal mouse path doesn't close them.

**Motion and speed**

- No loading screens. Data is local or prefetched, and a page appears complete.
- Animate only what needs confirming or orienting: a drag landing, a row settling into place, a dialog rising. A page where everything moves reads as a Christmas tree.
- Menus, submenus, pickers and popovers open in one frame, as Linear's do, and the sidebar hides fully and at once. The palette and dialogs keep a short fade; the palette's list eases to its rows' height as you type, while the rows themselves land in the key's frame.
- Display dashboards (the office wall) are the one exception: they may rotate and roll their figures, because nobody is clicking them.
- Layout changes ease and never snap (the motion primitives in `AGENTS.md`), but for the
  sidebar and the detail pane, which open and shut at once: an eased width re-lays the page
  every frame.
- The feel can't be judged from a still. When the question is how something moves, build the options in code and compare them running.

**Method**

- Stress-test every decision in light and dark, at every width that matters and on every view type, comparing before and after side by side.

## 2. HCI principles

These are the classic rules of human-computer interaction. Each one is named so that you can cite it in a review, and each is restated with what it means here. The short cases in italics are teaching examples from human-factors courses. They are there because they make the rule stick.

### Shneiderman's eight golden rules

The backbone. Every screen should survive all eight.

| #   | Rule                                | In our apps                                                                                                                                                                                                                                                                                                                                                                       |
| --- | ----------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | **Strive for consistency**          | One component per job, taken from `ui`. The same word means the same thing on every page and in every app. A given key does the same thing everywhere. _Two doors signed MEN and WOMEN with the signs swapped._                                                                                                                                                                   |
| 2   | **Shortcuts for frequent users**    | Every frequent action is in the keys registry and the ⌘K palette. Newcomers still get a visible path. _A ticket machine that asks one question per screen never strands a first-timer, and a panel with every button at once is fastest for regulars: serve both._                                                                                                                |
| 3   | **Informative feedback**            | Every action answers. An error says why it happened and what to do next, and never shows a bare code. _"User error: replace user."_                                                                                                                                                                                                                                               |
| 4   | **Design dialogs to yield closure** | A finished action lands visibly once (a toast, or a row settling), so the user knows it is done. Nothing else celebrates.                                                                                                                                                                                                                                                         |
| 5   | **Prevent errors**                  | Make the wrong action impossible, not merely labelled: disable what can't apply, constrain inputs, separate destructive actions from frequent ones. _B-17 pilots reaching for one switch hit the identical one beside it and crashed; knobs shaped like what they control fixed it. A dialysis ward stopped its line mix-ups only when it fitted connectors that could not join._ |
| 6   | **Permit easy reversal**            | Prefer undo to "are you sure?". Confirm only what can't be undone.                                                                                                                                                                                                                                                                                                                |
| 7   | **Keep users in control**           | Long work can be stopped or deferred, and nothing starts without the user. No forced flows. _Windows Update: it never asks when, and it won't let you stop it._                                                                                                                                                                                                                   |
| 8   | **Reduce short-term memory load**   | Recognition over recall. Show the active filters, the current selection and where you are. Never make someone remember a value from another screen.                                                                                                                                                                                                                               |

### Norman's principles of interaction

| Principle                     | In our apps                                                                                                                                                                                                          |
| ----------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Affordance and signifiers** | What looks clickable is clickable, and what isn't doesn't look it. Don't give static things raised, card-like or button-like decoration: that is a false affordance.                                                 |
| **Mapping**                   | A control sits next to what it changes and moves the way the thing moves. Sort controls belong on their column, and an action belongs on the row it acts on. _A road sign that puts the left-hand town on the left._ |
| **Constraints**               | Narrow the choices to the valid ones before the user picks, not after.                                                                                                                                               |
| **Feedback**                  | Within 100ms of every input, something visible happens.                                                                                                                                                              |
| **Conceptual model**          | The interface shows how the system really works (a run, a job, a dataset), so that the user's guesses are right.                                                                                                     |

### Laws worth naming

| Law                                                                                         | In our apps                                                                                                                             |
| ------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| **Fitts's law**: the time to hit a target grows with its distance and shrinks with its size | Frequent targets are big and close; dangerous ones are small and far. _A good keyboard has a large Backspace and a small, distant Esc._ |
| **Hick's law**: decision time grows with the number of choices                              | Show fewer options. Let the palette and filters narrow the choice instead of a long menu.                                               |
| **Working memory holds about four chunks** (Miller's 7±2, later revised down)               | Group and chunk. No screen should ask the user to hold more than a few things in mind.                                                  |
| **Doherty threshold**: under 400ms, people stay in flow                                     | Every interaction responds within 400ms, or shows that it is working.                                                                   |
| **Gestalt: proximity, similarity, common region**                                           | Space groups things before lines do, and lines before boxes. Things that look alike behave alike.                                       |
| **Progressive disclosure**                                                                  | Show what most people need, and reveal the rest on demand. This is Linear's "fields hidden until set".                                  |
| **Jakob's law**: people spend most of their time in other products                          | Follow the conventions they already know (Linear, GitHub, macOS) unless ours is clearly better.                                         |

### Human factors for monitoring

Most of our screens are dashboards that people watch rather than drive. Monitoring brings its own failure modes:

| Principle                                 | In our apps                                                                                                                                                                                                                  |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Honest indicators**                     | A status shows the real state, not a proxy for it. "Job submitted" isn't "job running". _At Three Mile Island, the valve light showed that the valve had been told to close, not that it had._                               |
| **No alarm flooding**                     | One level of alarm. When everything is red or pulsing, nothing is. _Three Mile Island again: dozens of alarms at once, and the operators could find none of them._                                                           |
| **Back into the loop**                    | Someone glancing at a wall or a tab must see within seconds what broke, where, and where to act.                                                                                                                             |
| **Inattentional blindness**               | Experienced users still miss what they aren't looking for, so never rely on anything critical being noticed. Make it impossible to miss, or impossible to get wrong.                                                         |
| **Design for the range, not the average** | Design for the 5th to 95th percentile: long names and short ones, empty data and huge data, a laptop and a wall TV.                                                                                                          |
| **Hint count**                            | _A parking machine covered in handwritten arrows and "please follow steps 1 to 6", with step 3 missing._ The number of hints measures how bad the design is. If something needs explaining, redesign it before you label it. |

### Context decides

None of these rules is absolute. A hard interface can be the right one: deleting a project, cancelling a running job or spending credits should take deliberate effort. Name the rule you are bending and why.

## 3. Restraint

Builders, and Claude above all, tend to overdesign. They add a badge, a subtitle, a helper paragraph, a status key or a card around a group, where position, an existing component or nothing at all would do. Each addition looks harmless on its own. Together they turn a quiet tool into the parking machine.

Before adding anything to a screen, go down this ladder and stop at the first step that works:

1. **Remove.** Does the screen need it at all?
2. **Reuse.** Does an existing `ui` component already do this job?
3. **Arrange.** Can position, grouping, alignment or mapping carry the meaning?
4. **Icon with a hint.** Can a familiar icon carry it, with a hint for newcomers?
5. **Words.** Only now, and as few as possible.

Every new piece of text has to answer: _what is lost if this is cut?_ If the answer is "not much", cut it.

Never add:

- Taglines or subtitles under a title.
- Helper paragraphs explaining how to use the screen (that is the hint count rule).
- Status keys and legends that a label on the thing itself could replace.
- Cards, borders or shadows used to group things that spacing already groups.
- A second way to show what is already shown.
- Animation that confirms nothing and orients no one.

## 4. The visual check

The builder never grades their own screens. Anyone who just built something sees what they meant, not what is there. Each round has three parts, and a screen passes only when all three do.

### Part 1: measured

Alignment is read from the DOM, never judged from a picture. Run the layout check over every route the change touches, with the routes it replaces as the original:

```sh
pnpm layout-check --urls after.json --before before.json --out <dir>
```

The urls file is described at the top of `tools/layout-check/cli.ts`; every tolerance is in `tools/layout-check/config.ts`. It measures at 1280×800 and 1920×1080 and writes `report.md` (failures first, each with its selector, its numbers and a cropped shot with the offending boxes outlined) and `report.json` (every number). Each failure is a P1:

1. **Shared edges**: text and cards on a page sit on a small set of left and right edges: page inset, card inset, one indent. An edge more than 1 px and up to 6 px off a busier one is a near miss; more left edges than the page declares fails. A surface inside a card (a code block, a callout) keeps its own inset.
2. **Equal siblings**: cards in a row share top, bottom and height; rows of a list share one height (truncate or clamp text that would wrap a row to a second line); no row is cut part way by its container.
3. **Same width across pages**: every page of an app has the same content width and header position, unless declared full-bleed.
4. **No dead space or cramming**: no card more than about a third empty (by height), so cards in one row carry balanced content; the first screen holds no more text items or colours than the page it replaces.

### Part 2: not worse than the original

Put before and after side by side for every page whose layout changed. A page that is not calmer, better aligned and less crammed than its original fails the round, whatever else is fixed. The fallback is the original layout with only the smoothness wins.

### Part 3: by eye

After every change to what a screen shows, a fresh reviewer (in an agent session, a subagent on the strongest model) checks it:

1. **Inputs**: the running app's URL and the routes touched, this document, the measured report, and one line saying what changed. Leave out the builder's reasoning; a reviewer handed the intent tends to confirm it.
2. **Shots**: each touched route in light and dark, at 1280×800 (laptop) and 1920×1080 (wall). For a change in motion, record the interaction as a short video or a frame strip, because stills can't show motion.
3. **Review**: work through the screens against sections 1 to 3. Name each problem by its principle ("Shneiderman 8: the active filter isn't visible after scrolling"), list what you would cut, and compare against what Linear would do.
4. **Verdict**: pass, or a list of fixes. The builder fixes and asks for a fresh check.

If a second round still fails part 1 or 2, stop and bring the shots to a person: revert the page, try once more, or drop it. After three rounds that still fail part 3, bring the open points to a person.

## 5. Gaps go upstream

When a screen needs a component, panel or pattern that `ui` doesn't have, build it in `ui` and open a pull request there. Never keep a copy inside an app: local copies drift, and the next app needs the same thing. While the pull request is open, the app can depend on its branch.

## 6. Where to look next

- `AGENTS.md` in this repo: token roles, the motion primitives, icons, hints and the component conventions.
- The brand guide (`website/docs/design-system.md`): logo, type and colour for anything public-facing.
- `cerulean-works/brand`: the logo and graded photographs. Clone it to use them.
- The gallery (`pnpm dev` here): every component, in light and dark, with its source.
