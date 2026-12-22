<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { IconName } from '../icon/icons.js';

	/** A view of the page's list: a link, so the view lives in the URL. */
	export interface ViewTab {
		id: string;
		label: string;
		/** The page with this view chosen (`?view=active`). */
		href: string;
		icon?: IconName;
	}

	/** A filter in use, drawn as Linear's chip: `Status  is any of  3 statuses  ×`. */
	export interface ViewFilter {
		id: string;
		/** What it filters on: `Status`. */
		field: string;
		/** How (default `is`): `is any of`, `≥`. */
		op?: string;
		/** What it keeps: `Running`, `3 statuses`. */
		value: string;
		/** Clicked: change it (open its values in the palette or a picker). */
		onedit?: () => void;
		onremove: () => void;
	}

	export interface ViewBarProps {
		/** The views, as tabs at the left; leave out for a list with one view. */
		views?: readonly ViewTab[];
		/** The chosen view's id. */
		view?: string;
		/** The filters in use. */
		filters?: readonly ViewFilter[];
		/** `+ Filter`: opens the app's filter picker (a palette level, a menu). */
		onfilter?: () => void;
		/** Clears every filter; offered once two are in use. */
		onclear?: () => void;
		/** What the list holds now, at the right: `128 runs`. */
		count?: string;
		/** The live search: filters as typed. Bind it; leave out for no search. */
		search?: string;
		/** The search field's placeholder (default `Search…`). */
		searchLabel?: string;
		/** The Display popover's body: columns, grouping, ordering. */
		display?: Snippet;
	}
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import * as Popover from '../popover/index.js';

	let {
		views = [],
		view,
		filters = [],
		onfilter,
		onclear,
		count,
		search = $bindable(),
		searchLabel = 'Search…',
		display
	}: ViewBarProps = $props();

	let bar = $state<HTMLElement | null>(null);
	let watching: MutationObserver | null = null;

	/**
	 * Runs a change from the keyboard without losing focus: once the focused control has gone
	 * (now, or when the app's filters update), focus moves to the chip's neighbour's ×, else (or
	 * with `at` -1, the Filter button redrawn as the first chip lands) the Filter button, never
	 * the page's body.
	 */
	function keeping(run: () => void, at = 0) {
		return () => {
			const had = !!bar?.contains(document.activeElement);
			run();
			if (!had || !bar) return;
			const root = bar;
			const settle = () => {
				const focus = document.activeElement;
				// Focus in the bar, or moved on elsewhere (the palette it opened): nothing to do yet.
				if (root.contains(focus)) return false;
				if (focus && focus !== document.body) return false;
				const removes = root.querySelectorAll<HTMLElement>('[data-filter-remove]');
				const next = at < 0 ? null : removes[Math.min(at, removes.length - 1)];
				(next ?? root.querySelector<HTMLElement>('[data-filter-button]'))?.focus();
				return true;
			};
			// One watch at a time: a new press ends the last.
			watching?.disconnect();
			const watch = new MutationObserver(() => {
				if (settle() || root.contains(document.activeElement)) watch.disconnect();
			});
			watching = watch;
			watch.observe(root, { childList: true, subtree: true });
			// Focus leaving the bar from a control still there: the person moved on, so done. Its
			// control taken away under it (a filter landing) is what the watch is for.
			const left = (e: FocusEvent) => {
				const from = e.target as Node;
				if (root.contains(e.relatedTarget as Node | null)) return;
				setTimeout(() => {
					if (!from.isConnected) return;
					watch.disconnect();
					root.removeEventListener('focusout', left);
				});
			};
			root.addEventListener('focusout', left);
			// Long enough for a filter picked from a palette or menu to land; it stops with the
			// first change that leaves focus in the bar.
			setTimeout(() => watch.disconnect(), 60_000);
		};
	}
</script>

<!--
	@component
	A list's view bar, Linear's: one 44px row in the page header's `toolbar`, every control on the
	title's left edge. View tabs (links: the view is in the URL), the filters in use as chips with
	`+ Filter` after them, then at the right the count, a live search and the Display popover.

	```svelte
	<Page title="Runs">
		{#snippet toolbar()}
			<ViewBar {views} view={page.url.searchParams.get('view') ?? 'all'} {filters}
				onfilter={() => palette.show(filterLevel)} count="128 runs" bind:search>
				{#snippet display()}...{/snippet}
			</ViewBar>
		{/snippet}
	</Page>
	```
-->
<div bind:this={bar} data-slot="view-bar" class="flex h-11 min-w-0 flex-1 items-center gap-1">
	{#if views.length}
		<nav aria-label="Views" class="flex flex-none items-center gap-1">
			<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved paths -->
			{#each views as v (v.id)}
				<!-- Switching views keeps focus on the view (SvelteKit would reset it to the body). -->
				<a
					href={v.href}
					data-sveltekit-keepfocus
					data-sveltekit-noscroll
					aria-current={v.id === view ? 'page' : undefined}
					class={[
						'flex h-7 items-center gap-1.5 rounded-md border px-2 text-body whitespace-nowrap',
						v.id === view
							? 'border-border bg-muted text-foreground'
							: 'border-transparent text-subtle hover:bg-muted hover:text-foreground'
					]}
				>
					{#if v.icon}<Icon name={v.icon} size="sm" class="text-muted-foreground" />{/if}
					{v.label}
				</a>
			{/each}
			<!-- eslint-enable svelte/no-navigation-without-resolve -->
		</nav>
		{#if filters.length || onfilter}
			<span class="mx-1 h-4 w-px flex-none bg-divider" aria-hidden="true"></span>
		{/if}
	{/if}

	<ul aria-label="Filters" class="flex min-w-0 items-center gap-1 overflow-x-auto">
		{#each filters as f, i (f.id)}
			<li
				class="flex h-7 flex-none items-center divide-x divide-divider rounded-md border text-body"
			>
				<span class="px-2 text-foreground">{f.field}</span>
				<span class="px-2 text-muted-foreground">{f.op ?? 'is'}</span>
				{#if f.onedit}
					<button
						type="button"
						class="h-full px-2 text-foreground hover:bg-muted"
						aria-label="{f.field}: {f.value}, change"
						onclick={f.onedit}
					>
						{f.value}
					</button>
				{:else}
					<span class="px-2 text-foreground">{f.value}</span>
				{/if}
				<button
					type="button"
					class="grid h-full w-7 place-items-center rounded-r-md text-muted-foreground hover:bg-muted hover:text-foreground"
					aria-label="Remove the {f.field} filter"
					data-filter-remove
					{@attach hint(`Remove the ${f.field} filter`)}
					onclick={keeping(f.onremove, i)}
				>
					<Icon name="x" size="xs" />
				</button>
			</li>
		{/each}
	</ul>
	{#if onfilter}
		<!-- Alone it says Filter; after chips it is a quiet icon, as Linear's. -->
		{#if filters.length}
			<Button
				variant="quiet"
				size="icon-bar"
				icon="list-filter"
				aria-label="Filter"
				data-filter-button
				onclick={keeping(onfilter, -1)}
			/>
		{:else}
			<Button
				variant="quiet"
				size="bar"
				icon="list-filter"
				data-filter-button
				onclick={keeping(onfilter, -1)}
			>
				Filter
			</Button>
		{/if}
	{/if}
	{#if onclear && filters.length > 1}
		<Button variant="quiet" size="bar" onclick={keeping(onclear)}>Clear filters</Button>
	{/if}

	<div class="ml-auto flex flex-none items-center gap-1">
		{#if count}
			<!-- On a phone the chips need the room: the count goes, the search folds to its icon. -->
			<span class="px-2 text-small text-muted-foreground tabular-nums max-sm:sr-only" role="status">
				{count}
			</span>
		{/if}
		{#if search !== undefined}
			<label
				class="flex h-7 w-40 items-center gap-1.5 rounded-md px-2 text-body text-subtle transition-[width] focus-within:w-56 focus-within:bg-muted hover:bg-muted max-sm:w-7 max-sm:focus-within:w-40"
			>
				<Icon name="search" size="sm" class="text-muted-foreground" />
				<!-- `/` finds it: a list's keys (`listKeys`) focus the page's [data-list-search]. -->
				<input
					data-list-search
					type="search"
					bind:value={search}
					placeholder={searchLabel}
					aria-label={searchLabel.replace(/…$/, '')}
					class="min-w-0 flex-1 bg-transparent text-foreground outline-none placeholder:text-faint"
				/>
			</label>
		{/if}
		{#if display}
			<Popover.Root>
				<Popover.Trigger variant="quiet" size="bar" icon="sliders-horizontal">
					Display
				</Popover.Trigger>
				<Popover.Content align="end" class="w-auto max-w-[calc(100vw-1rem)] min-w-56">
					{@render display()}
				</Popover.Content>
			</Popover.Root>
		{/if}
	</div>
</div>
