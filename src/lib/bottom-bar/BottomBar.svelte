<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { PaletteController } from '../palette/controller.svelte.js';

	export interface BottomBarProps {
		/** The page's path (`page.url.pathname`): the place it is in shows as current. */
		path: string;
		/** The palette in the bar, made with `variant: 'bar'`; default the one `setPalette` set. */
		controller?: PaletteController;
		/** Left of the field, folded away while the bar is open: the app's live status. */
		status?: Snippet;
		/** Right of the places, folded away while the bar is open: the theme, the account. */
		actions?: Snippet;
		/** Its name for assistive tech (default `Main`). */
		label?: string;
	}

	/** The room a page keeps clear at its foot so the bar never covers its last row, in px: the
	 * 44px row, its border and the 12px gap under it, with air above. */
	export const BOTTOM_BAR_CLEAR = 72;
</script>

<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import { getKeymap, placeAt } from '../keys/keymap.svelte.js';
	import { goOnPress } from '../keys/press.js';
	import CommandPalette from '../palette/CommandPalette.svelte';
	import { getPalette } from '../palette/controller.svelte.js';
	import { words } from '../words/index.js';

	/**
	 * The chrome of a dashboard-style app (Granary, Breadcrumbs): a bar floating at the foot of the
	 * window, `[status | ⌘ K field | places | actions]`, with the app's palette inline. ⌘ K, `/` or
	 * a click opens its rows above the field in 140ms; status, places and actions fold away and
	 * the rows hold one height while typing. Places are the keymap's top-level ones (no `parent`,
	 * not `nav: false`) and go on pointerdown. Pages keep `BOTTOM_BAR_CLEAR` px clear at their foot.
	 *
	 *   const palette = setPalette(new PaletteController({ keymap, variant: 'bar' }));
	 *   <KeyboardLayer onpalette={() => palette.toggle()} />
	 *   <BottomBar path={page.url.pathname}>{#snippet status()}...{/snippet}</BottomBar>
	 */
	let { path, controller, status, actions, label = words().main }: BottomBarProps = $props();

	const keymap = getKeymap();
	// Read once: the bar draws one palette for its life.
	// svelte-ignore state_referenced_locally
	const palette = controller ?? getPalette();

	$effect(() =>
		keymap.register({
			shortcuts: [
				{
					id: 'bar-search',
					label: words().search,
					keys: '/',
					run: () => palette.show(),
					// A list that searches (`listKeys`, with a field or its own search) takes `/`.
					when: () => !keymap.shortcuts.some((s) => s.id === 'list-search' && s.when?.() !== false)
				}
			]
		})
	);
	const listed = $derived(keymap.places.filter((p) => p.nav !== false && !p.parent));
	const current = $derived(placeAt(listed, path));
	const go = goOnPress((href) => keymap.navigate(href));

	// The room the page keeps clear, for what floats at the foot too (toasts sit above the bar).
	$effect(() => {
		const root = document.documentElement;
		root.style.setProperty('--bottom-bar-clear', `${BOTTOM_BAR_CLEAR}px`);
		return () => root.style.removeProperty('--bottom-bar-clear');
	});
</script>

{#snippet places()}
	<nav aria-label={label} class="flex items-center gap-0.5">
		<!-- eslint-disable svelte/no-navigation-without-resolve -- places hold resolved paths -->
		{#each listed as p (p.id)}
			{@const keys = keymap.lookup(p.id)}
			<a
				href={p.href}
				class={[
					'flex h-8 items-center gap-1.5 rounded-lg px-2 text-body whitespace-nowrap',
					'text-muted-foreground hover:bg-foreground/5 hover:text-foreground',
					'aria-[current=page]:bg-foreground/8 aria-[current=page]:text-foreground'
				]}
				aria-current={current?.id === p.id ? 'page' : undefined}
				{@attach go}
				{@attach hint(keys ? `${p.label}  ${keys}` : null)}
			>
				{#if p.icon}<Icon name={p.icon} size="sm" />{/if}
				<span class={p.icon && 'max-sm:sr-only'}>{p.label}</span>
			</a>
		{/each}
		<!-- eslint-enable svelte/no-navigation-without-resolve -->
	</nav>
{/snippet}

{#snippet end()}
	{@render places()}
	{@render actions?.()}
{/snippet}

<div
	class="pointer-events-none fixed inset-x-0 bottom-0 z-40 flex justify-center px-2 pb-3 sm:px-4"
	data-bottom-bar
>
	<CommandPalette
		controller={palette}
		start={status}
		{end}
		class="pointer-events-auto w-full max-w-160"
	/>
</div>
