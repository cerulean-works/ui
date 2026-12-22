# AGENTS.md: @cerulean-works/ui

Cerulean's shared Svelte 5 library: tokens, primitives, composites, keys, the command palette
and charts, published as `@cerulean-works/ui` (npm). Its SvelteKit routes are the gallery.

## Design

Every screen built on this library follows `docs/design.md`: Linear as the benchmark, the HCI
principles by name, restraint, and an independent visual check. The `design` skill
(`.claude/skills/design`, linked from `.agents/skills/design`) walks through it, and app repos
fetch both from `main`.

## Commands

```sh
pnpm dev          # the gallery, http://localhost:5173
pnpm check        # svelte-check
pnpm lint         # prettier --check + eslint
pnpm test         # vitest: *.spec.ts in node, *.svelte.spec.ts in Chromium
pnpm build        # gallery build + svelte-package + publint
node scripts/shoot.mjs <dir> [route...]   # light and dark screenshots of gallery pages
```

All four gates (`check`, `lint`, `test`, `build`) pass before a commit.

## Layout

- `src/lib/<folder>/`: one folder per component or family, with an `index.ts` listing what it
  exports. `src/lib/index.ts` re-exports every folder; apps import only from `@cerulean-works/ui`.
- `src/lib/styles/`: `tokens.css` (plain CSS, framework-free), `theme.css` (Tailwind layer),
  `fonts.css`.
- `src/routes/<group>/<slug>/`: a gallery page. `+page.svelte` renders `<Examples>` over the
  `NN-name.example.svelte` files beside it; each example is drawn light and dark with its own
  source under it. Groups: `primitives`, `composites`, `keys`, `palette`, `charts`, `pages`.
- `src/gallery/`: gallery-only helpers, never exported.

## Writing components (the bar is DX and clean code)

- **API first.** Write the usage you want in the example file, then the component. Props are
  few, named the same everywhere (`variant`, `size`, `value`, `open`, `disabled`, `icon`,
  `class`), bindable where a caller owns the state (`bind:open`, `bind:value`), typed with an
  exported `XProps`, and each prop has a one-line docstring saying what, not how.
- Every component has an `@component` comment with a short usage block.
- **Compound parts as namespaces**: `export * as Dialog from './dialog/index.js'` so callers
  write `<Dialog.Root>`, `<Dialog.Content>`. Single components export as `Button`, `Chip`.
- Variants with `tv` from `../utils/index.js` (never `tailwind-variants` directly) and classes
  merged with `cn`; both know the type scale.
- **Tokens only.** Sizes from the type scale (`text-micro|small|body|large|title|display`; no
  `text-[13px]`, no `text-sm`); colours from roles (`text-subtle`, `bg-card`, `border-divider`,
  `bg-series-3`); radius `rounded-xs|sm|md|lg|xl`; shadow `shadow-popover`; overlay `bg-overlay`.
  No hex, no `dark:` overrides where a role already flips.
- **Focus** comes from the base layer (`:focus-visible` gets the one ring). Add no
  `focus-visible:ring-*` of your own; use `focus-ring` only where an outline is clipped.
- **Motion** only where it confirms or orients: dialogs `animate-rise-in/out`, overlays
  `animate-fade-in/out`, sheets `animate-sheet-in/out`. Menus, submenus, pickers and popovers
  open and close in one frame (no animation), and the Sidebar hides fully and at once, as
  Linear's do. The palette's list eases to its rows' height; its rows land in the key's frame.
  A display dashboard (the wall) may rotate and roll figures; no other page does.
- **Chrome**: the page header is 44px (`PageHeader`, `h-11`). An app with many places uses
  `Sidebar`; a dashboard-style app uses `BottomBar`. Both take places from the `Keymap`, and
  the current one from `placeAt`.
- **Layout changes ease, never snap.** Content that grows and shrinks sits in `HeightBox`;
  an enter or exit that opens or closes space uses `transition:collapse`; keyed rows that
  reorder use `animate:reorder`, and a box growing into another `flipFrom`; content that swaps
  in place sits in `Swap`; lines draw in with `Spark`'s `draw` or `drawIn`; a reading moving to
  a new value eases over `--motion-data`. Apps call these and keep no copies. Durations come
  from the `--motion-*` tokens (`MOTION` in scripts); reduced motion ends everything at once.
- A landing page may play one arrival on its first load (`animate-arrive`, `StatTile`'s
  `arrive`). No other page-enter animation. The one pulse is `animate-breathe`, for something
  running right now (`Spark`'s `live`).
- **Icons** through `<Icon name="…" size="xs|sm|md|lg" />` only; add a missing icon to
  `icon/icons.ts` by its current Lucide name. `md` (16px) in nav rows, `sm` (14px) in 28px
  controls; `xs` (12px) never in a control, only beside small text.
- **Hints**, not `title=`: `{@attach hint('Text  ⌘ K')}`. Every icon-only button has one. A
  button for a keymap action takes `{@attach keymap.action('new-run')}` instead: its hint reads
  the label and keys from the keymap, so the chip can't drift from the binding.
- **Touches** (design.md section 3): `card()` / `cards()` for a hover card (one shared layer,
  mounted by `HintLayer`; never one per cell), `Breakdown` and `StackBar`, `Time`, `copyable`,
  `toast.undo`, `persisted`, `Skeleton` with `Late`. Figures and times through `format`; no
  `toLocaleString()` in `src/lib`.
- **Keys** (design.md section 6): lists take `listKeys`, arrows first. A part that opens a layer
  gives focus back to what opened it; a part that removes the focused control moves focus to
  its neighbour, never the page's body.
- No SvelteKit imports in `src/lib` (`$app/*`): navigation and routing are passed in.
- Readable top to bottom: no one-call helpers, no trivial wrappers, one job per function,
  lines under 100 columns. Relative imports in `src/lib` end in `.js`.
- No em dashes anywhere (code, comments, docs).

## Tests

A function that computes a value or enforces a rule gets a spec, with edge cases. Component
behaviour (keys, state, ARIA) gets a `*.svelte.spec.ts` with `vitest-browser-svelte`.

## Commits

Short conventional commits (`feat(dialog): add alert dialog`), no bodies unless needed, no
trailers or attribution.
