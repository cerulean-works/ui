<p align="center"><img src=".github/assets/banner.png" alt="UI" width="100%"></p>

Cerulean's shared Svelte 5 components: tokens, primitives, page composites, keyboard
shortcuts, the command palette and charts. One package for flock, breadcrumbs, canopy, the nest
console and granary.

## Use it

```sh
pnpm add @cerulean-works/ui
```

```css
/* src/routes/layout.css */
@import 'tailwindcss';
@import '@cerulean-works/ui/theme.css';

:root {
	--theme-accent: #8db8e4; /* your app's accent; every other colour derives from it */
}
```

```svelte
<script lang="ts">
	import { Button, HintLayer, hint } from '@cerulean-works/ui';
</script>

<Button variant="primary" icon="plus">New run</Button>
<Button size="icon-bar" variant="quiet" icon="settings" {@attach hint('Settings')} />

<HintLayer />
```

Mount `<HintLayer />` and `<Toaster />` once in the root layout, and import `toast` from
`@cerulean-works/ui` (not from `svelte-sonner`), so every toast reaches the one Toaster.

Dark mode is the `dark` class on `<html>`. Without Tailwind, link `@cerulean-works/ui/tokens.css`
for the colour, type and motion tokens alone.

## Design

[`docs/design.md`](docs/design.md) is how Cerulean interfaces are designed: Linear as the
benchmark, the HCI principles, restraint and the visual check. Agents load it through the `design`
skill.

## Develop

`pnpm dev` opens the gallery. See `AGENTS.md` for the conventions and gates.

Fonts: Host Grotesk and Geist, SIL Open Font License 1.1 (`src/lib/fonts/`).
