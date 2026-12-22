<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface SidebarProps {
		/** The page's path (`page.url.pathname`): the place it is in shows as current. */
		path: string;
		/** Its name for assistive tech (default `Main`). */
		label?: string;
		/** Above the places: the workspace switcher, with a `Sidebar.Toggle` at its right. */
		header?: Snippet;
		/** Below the places: an app's own lists (projects, teams). */
		children?: Snippet;
		/** At the foot: the account, help. */
		footer?: Snippet;
	}
</script>

<script lang="ts">
	import { onMount, tick, untrack } from 'svelte';
	import type { Attachment } from 'svelte/attachments';
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import { getKeymap, placeAt, type Place } from '../keys/keymap.svelte.js';
	import { goOnPress } from '../keys/press.js';
	import { DRAWER_BELOW, SIDEBAR_WIDTH, getSidebar } from './state.svelte.js';

	/**
	 * The app's sidebar, Linear's: the keymap's places as 28px rows of 13px text, each led by its
	 * 16px icon, the current one grey. A place's children (its `parent`) list under it while either
	 * is current, so nothing is inserted above the pointer. Rows go on pointerdown. `[` hides it
	 * and the page takes its width in the same frame; its right edge drags between 200 and 420px.
	 * Below 768px it is a drawer over the page, closed after a place is chosen.
	 *
	 *   <div class="flex h-dvh">
	 *     <Sidebar path={page.url.pathname}>{#snippet header()}...{/snippet}</Sidebar>
	 *     <main class="min-w-0 flex-1">...</main>
	 *   </div>
	 */
	let { path, label = 'Main', header, children, footer }: SidebarProps = $props();

	const sidebar = getSidebar();
	const keymap = getKeymap();

	$effect(() =>
		keymap.register({
			shortcuts: [
				{
					id: 'toggle-sidebar',
					label: 'Hide or show the sidebar',
					keys: '[',
					run: () => sidebar.toggle()
				}
			]
		})
	);

	let aside = $state<HTMLElement | null>(null);

	// Focus inside a sidebar about to hide (beside the page, `[` or its toggle) goes to the toggle
	// left showing, the page header's, never to the page's body. The drawer gives focus back itself.
	$effect.pre(() => {
		const shown = sidebar.shown;
		untrack(() => {
			if (shown || sidebar.drawer || !aside?.contains(document.activeElement)) return;
			tick().then(() => document.querySelector<HTMLElement>('[data-sidebar-toggle]')?.focus());
		});
	});

	/** Up and Down (and Home, End) move focus over the places, as in any list. */
	function moveFocus(e: KeyboardEvent) {
		const keys = ['ArrowDown', 'ArrowUp', 'Home', 'End'];
		if (!keys.includes(e.key) || e.altKey || e.metaKey || e.ctrlKey) return;
		const links = [...(e.currentTarget as HTMLElement).querySelectorAll<HTMLElement>('a[href]')];
		const at = links.indexOf(document.activeElement as HTMLElement);
		if (at < 0) return;
		e.preventDefault();
		const to =
			e.key === 'Home'
				? 0
				: e.key === 'End'
					? links.length - 1
					: Math.max(0, Math.min(links.length - 1, at + (e.key === 'ArrowDown' ? 1 : -1)));
		links[to].focus();
	}

	onMount(() => {
		const narrow = matchMedia(`(max-width: ${DRAWER_BELOW - 1}px)`);
		const on = () => (sidebar.drawer = narrow.matches);
		on();
		narrow.addEventListener('change', on);
		return () => narrow.removeEventListener('change', on);
	});

	/**
	 * The drawer is a modal: it takes focus as it opens, keeps Tab inside, closes on Escape, and
	 * gives focus back to what opened it (the header's toggle).
	 */
	const modal: Attachment<HTMLElement> = (node) => {
		const opener = document.activeElement as HTMLElement | null;
		const focusable = () =>
			[...node.querySelectorAll<HTMLElement>('a[href], button, input, [tabindex="0"]')].filter(
				(el) => !el.closest('[inert]')
			);
		(node.querySelector<HTMLElement>('[aria-current="page"]') ?? focusable()[0])?.focus();
		const keydown = (e: KeyboardEvent) => {
			if (e.key === 'Escape') {
				e.preventDefault();
				e.stopPropagation();
				sidebar.chosen();
			} else if (e.key === 'Tab') {
				const all = focusable();
				const at = all.indexOf(document.activeElement as HTMLElement);
				const edge = e.shiftKey ? 0 : all.length - 1;
				if (at === edge || at === -1) {
					e.preventDefault();
					all[e.shiftKey ? all.length - 1 : 0]?.focus();
				}
			}
		};
		node.addEventListener('keydown', keydown);
		return () => {
			node.removeEventListener('keydown', keydown);
			if (opener?.isConnected) opener.focus();
		};
	};

	const listed = $derived(keymap.places.filter((p) => p.nav !== false));
	const current = $derived(placeAt(listed, path));
	const top = $derived(listed.filter((p) => !p.parent));
	const under = (id: string) => listed.filter((p) => p.parent === id);
	const opened = (p: Place) => current?.id === p.id || current?.parent === p.id;

	const go = goOnPress((href) => {
		keymap.navigate(href);
		sidebar.chosen();
	});

	// Dragging the right edge: the width follows the pointer, held between the bounds.
	let from: { x: number; width: number } | null = null;
	function grab(e: PointerEvent) {
		if (e.button !== 0) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		from = { x: e.clientX, width: sidebar.width };
	}
	function drag(e: PointerEvent) {
		if (from) sidebar.resize(from.width + e.clientX - from.x);
	}
	function edgeKey(e: KeyboardEvent) {
		const step = e.key === 'ArrowRight' ? 16 : e.key === 'ArrowLeft' ? -16 : 0;
		if (!step) return;
		e.preventDefault();
		sidebar.resize(sidebar.width + step);
	}

	// A 24px slot holds the 16px icon, so icons and labels each start on one edge; nested rows
	// step in by one slot, under their parent's label.
	const ROW =
		'flex h-7 items-center gap-2 rounded-md px-1 text-body text-sidebar-foreground ' +
		'hover:bg-sidebar-accent aria-[current=page]:bg-sidebar-accent ' +
		'aria-[current=page]:font-medium';
</script>

{#snippet row(p: Place)}
	{@const keys = keymap.lookup(p.id)}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- places hold resolved paths -->
	<a
		class={ROW}
		href={p.href}
		aria-current={current?.id === p.id ? 'page' : undefined}
		{@attach go}
		{@attach hint(keys ? `${p.label}  ${keys}` : null)}
	>
		<span class="grid size-6 flex-none place-items-center text-muted-foreground">
			{#if p.icon}<Icon name={p.icon} size="md" />{/if}
		</span>
		<span class="min-w-0 flex-1 truncate">{p.label}</span>
		{#if p.count != null}
			<span class="px-1 text-small text-muted-foreground tabular-nums">{p.count}</span>
		{/if}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{/snippet}

{#if sidebar.shown}
	{#if sidebar.drawer}
		<!-- The drawer's scrim: a click outside closes it. -->
		<button
			type="button"
			class="fixed inset-0 z-40 bg-overlay"
			aria-label="Close the sidebar"
			tabindex="-1"
			onclick={() => sidebar.toggle()}
		></button>
	{/if}
	<aside
		class={[
			'flex h-full flex-none flex-col bg-sidebar text-sidebar-foreground',
			sidebar.drawer
				? 'fixed inset-y-0 left-0 z-50 w-[min(18rem,85vw)] shadow-popover'
				: 'relative border-r border-sidebar-border',
			// Before the window is read (the server's frame), a phone shows no open sidebar.
			!sidebar.drawer && `max-md:hidden`
		]}
		style:width={sidebar.drawer ? undefined : `${sidebar.width}px`}
		aria-label={label}
		role={sidebar.drawer ? 'dialog' : undefined}
		aria-modal={sidebar.drawer || undefined}
		{@attach sidebar.drawer && modal}
		bind:this={aside}
	>
		{#if header}<div class="flex h-11 flex-none items-center gap-1 px-2">
				{@render header()}
			</div>{/if}
		<!-- Its keydown only moves focus between its links, which take the keys first. -->
		<!-- svelte-ignore a11y_no_noninteractive_element_interactions -->
		<nav class="min-h-0 flex-1 overflow-y-auto px-2 py-1" aria-label={label} onkeydown={moveFocus}>
			<ul class="grid gap-px">
				{#each top as p (p.id)}
					<li>
						{@render row(p)}
						{#if opened(p) && under(p.id).length}
							<ul class="ml-6 grid gap-px pt-px" aria-label={p.label}>
								{#each under(p.id) as c (c.id)}<li>{@render row(c)}</li>{/each}
							</ul>
						{/if}
					</li>
				{/each}
			</ul>
			{@render children?.()}
		</nav>
		{#if footer}<div class="flex-none px-2 py-2">{@render footer()}</div>{/if}
		{#if !sidebar.drawer}
			<!-- The edge: drag, or focus it and use the arrows; a double click sets the default. -->
			<!-- A focusable separator is ARIA's window splitter, which Svelte's check does not know. -->
			<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
			<div
				class="absolute inset-y-0 -right-1 w-2 cursor-col-resize hover:bg-ring/30 focus-visible:bg-ring/30 focus-visible:outline-none"
				role="separator"
				aria-orientation="vertical"
				aria-label="Sidebar width"
				aria-valuemin={SIDEBAR_WIDTH.min}
				aria-valuemax={SIDEBAR_WIDTH.max}
				aria-valuenow={sidebar.width}
				tabindex="0"
				onpointerdown={grab}
				onpointermove={drag}
				onpointerup={() => (from = null)}
				onpointercancel={() => (from = null)}
				ondblclick={() => sidebar.resize(SIDEBAR_WIDTH.default)}
				onkeydown={edgeKey}
			></div>
		{/if}
	</aside>
{/if}
