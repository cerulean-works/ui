<script lang="ts" module>
	import { Command } from 'bits-ui';
	import { enterDefault, searchScore } from '../palette/search.js';
	import type { Snippet } from 'svelte';
	import type { ButtonProps } from '../button/Button.svelte';
	import type { IconName } from '../icon/icons.js';
	import type { PickerFilter } from './order.js';

	/** One row of a picker. */
	export interface PickerItem {
		value: string;
		label: string;
		/** More words it is found by: an email, a handle, an old name. */
		keywords?: string[];
		/** A leading icon; or `avatar`, or `color`. */
		icon?: IconName;
		/** A person: their avatar leads the row. */
		avatar?: { name: string; src?: string | null };
		/** A leading colour dot, any CSS colour: a label's, a project's. */
		color?: string;
		/** Muted text at the row's right: an email, a count, a shortcut. */
		detail?: string;
		disabled?: boolean;
		/** Rows inside it (a folder's): choosing it, Tab or → opens them, not picks it. */
		level?: PickerLevel;
	}

	/** The rows inside a row, read (or searched) when it opens and as the filter changes. */
	export interface PickerLevel {
		/** Its chip in the filter box: `checkpoints`. */
		label: string;
		/** Its rows for what's typed; a promise is aborted when the filter or the level changes. */
		items: (text: string, signal: AbortSignal) => PickerItem[] | Promise<PickerItem[]>;
	}

	export type PickerValue = string | null | string[];

	export interface PickerProps<V extends PickerValue = PickerValue> {
		/**
		 * The chosen value: a string (or `null`) picks one and closes; a `string[]` picks many,
		 * toggling, and stays open.
		 */
		value: V;
		items: readonly PickerItem[];
		/** What is picked: the trigger's text while nothing is, and the filter box's name. */
		label: string;
		/** The filter box's placeholder (default `Filter…`). */
		placeholder?: string;
		/** The list in place, without a trigger or popover: inside a menu, a panel. */
		inline?: boolean;
		/** Whether the popover is open; bind it to open it from elsewhere. */
		open?: boolean;
		/** Scores an item for the search; 0 hides it. Default: the palette's typo-tolerant `searchScore`. */
		filter?: PickerFilter;
		/**
		 * Searches the server once `minSearch` characters are typed, after a rest: its answer is
		 * shown in its own order, an older one narrowed here while the next is on its way. `items`
		 * shows until then (the chosen, the recent).
		 */
		search?: (text: string, signal: AbortSignal) => Promise<PickerItem[]>;
		/** Characters typed before `search` is asked (default 1). */
		minSearch?: number;
		/** Offers "Create …" last when no label matches the search exactly. */
		oncreate?: (text: string) => void;
		/** After the value changes. */
		onchange?: (value: V) => void;
		/** The default trigger's look, as Button's (default `outline`, `md`). */
		variant?: Extract<ButtonProps['variant'], 'outline' | 'quiet' | 'ghost'>;
		size?: Extract<ButtonProps['size'], 'sm' | 'bar' | 'md'>;
		/** A trigger of your own: spread `props` on a Button. */
		trigger?: Snippet<[{ props: Record<string, unknown>; selected: PickerItem[] }]>;
		/**
		 * Said when nothing matches (default `No matches`), or a snippet given the text typed: what
		 * to do next (a link to send, a way to add one).
		 */
		empty?: string | Snippet<[string]>;
		/** The list's own classes (its width, in a popover). */
		class?: string;
	}

	const scoreLabel: PickerFilter = (text, label, keywords) => searchScore(text, label, keywords);

	/** How long typing rests before the server is asked: the palette's rest. */
	export const SEARCH_REST_MS = 80;
</script>

<script lang="ts" generics="V extends PickerValue">
	import { tick, untrack } from 'svelte';
	import Avatar from '../avatar/Avatar.svelte';
	import Icon from '../icon/Icon.svelte';
	import * as Popover from '../popover/index.js';
	import { cn } from '../utils/index.js';
	import { filterItems, offersCreate, pinnedFirst } from './order.js';
	import { words } from '../words/index.js';

	let {
		value = $bindable(),
		items,
		label,
		placeholder = words().filterItems,
		inline = false,
		open = $bindable(false),
		filter = scoreLabel,
		search,
		minSearch = 1,
		oncreate,
		onchange,
		variant = 'outline',
		size = 'md',
		trigger,
		empty = words().noMatches,
		class: className
	}: PickerProps<V> = $props();

	const uid = $props.id();
	const CREATE = `${uid}-create`;

	let query = $state('');
	/** The row the keys are on (bits-ui's Command value), not the chosen one. */
	let active = $state('');
	let input = $state<HTMLInputElement | null>(null);

	const multiple = $derived(Array.isArray(value));
	const chosen = $derived(new Set<string>(Array.isArray(value) ? value : value ? [value] : []));

	/** The levels open, outermost first. */
	let stack = $state.raw<PickerLevel[]>([]);
	const level = $derived(stack.at(-1) ?? null);
	/** What the server (or the open level) last answered, and for what. */
	let answer = $state.raw<{ level: PickerLevel | null; text: string; items: PickerItem[] } | null>(
		null
	);
	let loading = $state(false);
	let failed = $state<string | null>(null);
	/** Rows the server has given, so a chosen one keeps its label after the search moves on. */
	let seen = $state.raw<Record<string, PickerItem>>({});

	const text = $derived(query.trim());
	/** Where the rows come from now: the open level, or the server once enough is typed. */
	const remote = $derived(level ? level.items : search && text.length >= minSearch ? search : null);
	const mine = $derived(answer && answer.level === level ? answer : null);
	/** The server's answer to exactly what's typed is taken whole, in its order. */
	const answered = $derived(!!mine && mine.text === text);
	const base = $derived(remote ? (mine?.items ?? []) : items);

	const selected = $derived.by(() => {
		const byValue = { ...seen, ...Object.fromEntries(items.map((i) => [i.value, i])) };
		return [...chosen].flatMap((v) => (byValue[v] ? [byValue[v]] : []));
	});

	/** The values chosen when the list opened, which lead it until it opens again. */
	let pinned = $state(untrack(() => new Set(chosen)));
	const ordered = $derived(level ? base : pinnedFirst(base, pinned));
	const shown = $derived(answered ? ordered : filterItems(ordered, query, filter));
	// From a server search, Create waits for its answer to the text: the item may exist.
	const searching = $derived(loading || (!!remote && !mine));
	const creates = $derived(
		!!oncreate && !level && (!remote || answered) && offersCreate(base, query)
	);
	/** Nothing matched, and the caller says what to do next (a snippet). */
	const nextStep = $derived(
		typeof empty === 'function' && !creates && !failed && !shown.length && !searching
	);

	// Asks the level or the server after a rest (a level's first read at once), the last ask
	// aborted by the next. What it answered stays shown, narrowed, until the next lands.
	$effect(() => {
		const load = remote;
		const at = level;
		const typed = text;
		if (!load) {
			loading = false;
			failed = null;
			return;
		}
		const abort = new AbortController();
		const first = untrack(() => !answer || answer.level !== at);
		const timer = setTimeout(
			async () => {
				loading = true;
				failed = null;
				try {
					const found = await load(typed, abort.signal);
					if (abort.signal.aborted) return;
					answer = { level: at, text: typed, items: found };
					// Kept for the label of a row chosen from it, a level's rows too.
					seen = { ...seen, ...Object.fromEntries(found.map((i) => [i.value, i])) };
				} catch (failure) {
					if (abort.signal.aborted) return;
					failed =
						failure instanceof Error && failure.message ? failure.message : words().searchFailed;
				}
				loading = false;
			},
			at && first ? 0 : SEARCH_REST_MS
		);
		return () => {
			clearTimeout(timer);
			abort.abort();
		};
	});
	/** A rule after the pinned rows, while the list is unfiltered. */
	const pinnedCount = $derived(
		query.trim() || level ? 0 : ordered.filter((i) => pinned.has(i.value)).length
	);

	// A new query puts the keys where the palette's would be (`enterDefault`): on its best match,
	// or on Create when that is only a typo away, so typing a new name and Enter creates it. Set
	// after the rows render, or the list, not finding a Create row yet, falls back to its first.
	$effect(() => {
		void query;
		const next = untrack(() => {
			const create = { value: CREATE, label: query, create: true };
			return enterDefault(query, creates ? [...shown, create] : shown)?.value ?? '';
		});
		void tick().then(() => (active = next));
	});

	// Opening, however it is opened (the trigger, or `bind:open` from elsewhere), starts afresh:
	// the chosen rows first and nothing typed. Before the list draws, so it never shows the old.
	$effect.pre(() => {
		if (!open) return;
		untrack(() => {
			pinned = new Set(chosen);
			query = '';
			stack = [];
		});
	});

	function commit(next: PickerValue) {
		value = next as V;
		onchange?.(next as V);
	}

	function enter(item: PickerItem) {
		if (!item.level) return false;
		stack = [...stack, item.level];
		query = '';
		return true;
	}

	function up() {
		stack = stack.slice(0, -1);
		query = '';
	}

	function pick(item: PickerItem) {
		if (enter(item)) return;
		if (Array.isArray(value)) {
			commit(
				chosen.has(item.value) ? value.filter((v) => v !== item.value) : [...value, item.value]
			);
		} else {
			commit(item.value);
			open = false;
		}
	}

	function create() {
		oncreate?.(query.trim());
		query = '';
		if (!multiple) open = false;
	}

	/** A click on a row leaves focus in the filter box, so typing goes on filtering. */
	function keepFocus(e: MouseEvent) {
		e.preventDefault();
	}

	/**
	 * Escape clears the filter first, then leaves a level; on an empty one at the top it closes,
	 * as usual. Backspace on an empty filter leaves a level; Tab and → (at the end) open one.
	 */
	function onkeydown(e: KeyboardEvent) {
		const field = e.currentTarget as HTMLInputElement;
		const take = () => {
			e.preventDefault();
			e.stopPropagation();
		};
		if (e.key === 'Escape' && (query || stack.length)) {
			take();
			if (query) query = '';
			else up();
		} else if (e.key === 'Backspace' && !query && stack.length && !e.repeat) {
			take();
			up();
		} else if (
			(e.key === 'Tab' && !e.shiftKey) ||
			(e.key === 'ArrowRight' && field.selectionStart === query.length)
		) {
			const row = shown.find((i) => i.value === active);
			if (row?.level) {
				take();
				enter(row);
			}
		}
	}
</script>

<!--
	@component
	Picks one or many from a list, filtered by typing: the one picker behind every assignee,
	label, dataset and column choice. It opens focused on its filter, the chosen rows first; a
	row toggled while it is open stays where it is until it opens again. A directory too big to
	send searches the server (`search`); a row with rows inside (a folder) opens them as a level,
	Backspace or Escape going back up.

	```svelte
	<Picker bind:value={owner} label="Owner" items={people} />
	<Picker bind:value={tags} label="Tags" items={tagItems} oncreate={addTag} />
	<Picker bind:value={columns} label="Columns" items={columnItems} inline />
	<Picker bind:value={owner} label="Owner" items={recent} search={findPeople} minSearch={2} />
	```
-->
{#snippet lead(item: PickerItem)}
	{#if item.avatar}
		<Avatar name={item.avatar.name} src={item.avatar.src} size="xs" decorative />
	{:else if item.icon}
		<Icon name={item.icon} size="sm" class="text-muted-foreground" />
	{:else if item.color}
		<span class="grid size-3.5 flex-none place-items-center" aria-hidden="true">
			<span class="size-2 rounded-full" style:background={item.color}></span>
		</span>
	{/if}
{/snippet}

{#snippet list()}
	<Command.Root
		shouldFilter={false}
		loop
		bind:value={active}
		data-slot="picker"
		class={cn(
			'flex min-w-0 flex-col overflow-hidden text-body text-popover-foreground',
			inline ? 'rounded-lg border bg-popover' : 'w-64',
			className
		)}
	>
		<div class="flex h-9 flex-none items-center gap-1.5 border-b border-divider px-3">
			{#each stack as inside, i (i)}
				<span
					class="flex h-6 max-w-32 flex-none items-center gap-0.5 rounded-sm bg-muted pr-1 pl-1.5 text-small text-subtle"
				>
					<span class="truncate">{inside.label}</span>
					<Icon name="chevron-right" size="xs" class="text-faint" />
				</span>
			{/each}
			<Command.Input
				bind:ref={input}
				bind:value={query}
				{placeholder}
				aria-label={label}
				spellcheck="false"
				autocomplete="off"
				class="h-full min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-faint"
				{onkeydown}
			/>
		</div>
		<Command.List class="max-h-72 overflow-y-auto p-1" aria-label={label}>
			{#each shown as item, i (item.value)}
				{@const checked = chosen.has(item.value)}
				{#if i === pinnedCount && i > 0}
					<Command.Separator class="-mx-1 my-1 h-px bg-divider" />
				{/if}
				<Command.Item
					value={item.value}
					keywords={item.keywords}
					disabled={item.disabled}
					onSelect={() => pick(item)}
					onmousedown={keepFocus}
					data-checked={checked || undefined}
					class={[
						'flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 outline-none select-none',
						'aria-selected:bg-muted data-disabled:pointer-events-none data-disabled:opacity-50'
					]}
				>
					{#if multiple}
						<span
							class={[
								'grid size-3.5 flex-none place-items-center rounded-xs border',
								checked ? 'border-primary bg-primary text-primary-foreground' : 'border-faint'
							]}
							aria-hidden="true"
						>
							{#if checked}<Icon name="check" size="xs" />{/if}
						</span>
					{/if}
					{@render lead(item)}
					<span class="min-w-0 truncate">{item.label}</span>
					{#if item.detail}
						<span class="ml-auto min-w-0 shrink-[3] truncate pl-2 text-small text-muted-foreground">
							{item.detail}
						</span>
					{/if}
					{#if !multiple && checked}
						<Icon name="check" size="sm" class={item.detail ? '' : 'ml-auto'} />
					{/if}
					{#if item.level}
						<Icon
							name="chevron-right"
							size="sm"
							class={['text-faint', !item.detail && !checked && 'ml-auto']}
						/>
					{/if}
				</Command.Item>
			{/each}
			{#if creates}
				{#if shown.length}<Command.Separator class="-mx-1 my-1 h-px bg-divider" />{/if}
				<Command.Item
					value={CREATE}
					onSelect={create}
					onmousedown={keepFocus}
					class="flex h-8 cursor-pointer items-center gap-2 rounded-md px-2 outline-none select-none aria-selected:bg-muted"
				>
					<Icon name="plus" size="sm" class="text-muted-foreground" />
					<span class="min-w-0 truncate">{words().createNamed(query.trim())}</span>
				</Command.Item>
			{:else if failed}
				<p class="px-2 py-1.5 text-destructive" role="alert">{failed}</p>
			{:else if !shown.length}
				<!-- A first answer on its way says so in words, not a spinner: rows replace it. -->
				{#if searching}
					<p class="px-2 py-1.5 text-muted-foreground" role="status">{words().searching}</p>
				{:else if typeof empty === 'string'}
					<p class="px-2 py-1.5 text-muted-foreground" role="status">{empty}</p>
				{/if}
			{/if}
		</Command.List>
		<!-- What to do next sits under the list, not in it: its link or button is no option, and
			Tab reaches it from the field. -->
		{#if nextStep && typeof empty === 'function'}
			<div class="border-t border-divider px-3 py-2">{@render empty(query.trim())}</div>
		{/if}
	</Command.Root>
{/snippet}

{#if inline}
	{@render list()}
{:else}
	<Popover.Root bind:open>
		{#if trigger}
			<Popover.Trigger>
				{#snippet child({ props })}{@render trigger({ props, selected })}{/snippet}
			</Popover.Trigger>
		{:else}
			<Popover.Trigger {variant} {size} class="max-w-full justify-start">
				{#if selected.length}
					{@render lead(selected[0])}
					<span class="min-w-0 truncate">{selected[0].label}</span>
					{#if selected.length > 1}
						<span class="text-muted-foreground tabular-nums">+{selected.length - 1}</span>
					{/if}
				{:else}
					<span class="min-w-0 truncate text-muted-foreground">{label}</span>
				{/if}
				<Icon name="chevron-down" size="sm" class="-mr-0.5 ml-auto text-muted-foreground" />
			</Popover.Trigger>
		{/if}
		<Popover.Content
			align="start"
			class="w-auto gap-0 p-0"
			onOpenAutoFocus={(e) => {
				e.preventDefault();
				input?.focus();
			}}
		>
			{@render list()}
		</Popover.Content>
	</Popover.Root>
{/if}
