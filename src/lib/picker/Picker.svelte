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
		/** Offers "Create …" last when no label matches the search exactly. */
		oncreate?: (text: string) => void;
		/** After the value changes. */
		onchange?: (value: V) => void;
		/** The default trigger's look, as Button's (default `outline`, `md`). */
		variant?: Extract<ButtonProps['variant'], 'outline' | 'quiet' | 'ghost'>;
		size?: Extract<ButtonProps['size'], 'sm' | 'bar' | 'md'>;
		/** A trigger of your own: spread `props` on a Button. */
		trigger?: Snippet<[{ props: Record<string, unknown>; selected: PickerItem[] }]>;
		/** Said when nothing matches (default `No matches`). */
		empty?: string;
		/** The list's own classes (its width, in a popover). */
		class?: string;
	}

	const scoreLabel: PickerFilter = (search, label, keywords) =>
		searchScore(search, label, keywords);
</script>

<script lang="ts" generics="V extends PickerValue">
	import { tick, untrack } from 'svelte';
	import Avatar from '../avatar/Avatar.svelte';
	import Icon from '../icon/Icon.svelte';
	import * as Popover from '../popover/index.js';
	import { cn } from '../utils/index.js';
	import { filterItems, offersCreate, pinnedFirst } from './order.js';

	let {
		value = $bindable(),
		items,
		label,
		placeholder = 'Filter…',
		inline = false,
		open = $bindable(false),
		filter = scoreLabel,
		oncreate,
		onchange,
		variant = 'outline',
		size = 'md',
		trigger,
		empty = 'No matches',
		class: className
	}: PickerProps<V> = $props();

	const uid = $props.id();
	const CREATE = `${uid}-create`;

	let search = $state('');
	/** The row the keys are on (bits-ui's Command value), not the chosen one. */
	let active = $state('');
	let input = $state<HTMLInputElement | null>(null);

	const multiple = $derived(Array.isArray(value));
	const chosen = $derived(new Set<string>(Array.isArray(value) ? value : value ? [value] : []));
	const selected = $derived(items.filter((item) => chosen.has(item.value)));

	/** The values chosen when the list opened, which lead it until it opens again. */
	let pinned = $state(untrack(() => new Set(chosen)));
	const ordered = $derived(pinnedFirst(items, pinned));
	const shown = $derived(filterItems(ordered, search, filter));
	const creates = $derived(!!oncreate && offersCreate(items, search));
	/** A rule after the pinned rows, while the list is unfiltered. */
	const pinnedCount = $derived(
		search.trim() ? 0 : ordered.filter((i) => pinned.has(i.value)).length
	);

	// A new search puts the keys where the palette's would be (`enterDefault`): on its best match,
	// or on Create when that is only a typo away, so typing a new name and Enter creates it. Set
	// after the rows render, or the list, not finding a Create row yet, falls back to its first.
	$effect(() => {
		void search;
		const next = untrack(() => {
			const create = { value: CREATE, label: search, create: true };
			return enterDefault(search, creates ? [...shown, create] : shown)?.value ?? '';
		});
		void tick().then(() => (active = next));
	});

	// Opening, however it is opened (the trigger, or `bind:open` from elsewhere), starts afresh:
	// the chosen rows first and nothing typed. Before the list draws, so it never shows the old.
	$effect.pre(() => {
		if (!open) return;
		untrack(() => {
			pinned = new Set(chosen);
			search = '';
		});
	});

	function commit(next: PickerValue) {
		value = next as V;
		onchange?.(next as V);
	}

	function pick(item: PickerItem) {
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
		oncreate?.(search.trim());
		search = '';
		if (!multiple) open = false;
	}

	/** A click on a row leaves focus in the filter box, so typing goes on filtering. */
	function keepFocus(e: MouseEvent) {
		e.preventDefault();
	}

	/** Escape clears the filter first; on an empty one it closes, as usual. */
	function onkeydown(e: KeyboardEvent) {
		if (e.key !== 'Escape' || !search) return;
		e.preventDefault();
		e.stopPropagation();
		search = '';
	}
</script>

<!--
	@component
	Picks one or many from a list, filtered by typing: the one picker behind every assignee,
	label, dataset and column choice. It opens focused on its filter, the chosen rows first; a
	row toggled while it is open stays where it is until it opens again.

	```svelte
	<Picker bind:value={owner} label="Owner" items={people} />
	<Picker bind:value={tags} label="Tags" items={tagItems} oncreate={addTag} />
	<Picker bind:value={columns} label="Columns" items={columnItems} inline />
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
		<div class="flex h-9 flex-none items-center border-b border-divider px-3">
			<Command.Input
				bind:ref={input}
				bind:value={search}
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
					<span class="min-w-0 truncate">Create “{search.trim()}”</span>
				</Command.Item>
			{:else if !shown.length}
				<p class="px-2 py-1.5 text-muted-foreground">{empty}</p>
			{/if}
		</Command.List>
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
