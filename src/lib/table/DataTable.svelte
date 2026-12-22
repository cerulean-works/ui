<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { HTMLAttributes } from 'svelte/elements';
	import type { DataTableSort } from './sort.js';

	/** A column of a `DataTable`. */
	export interface DataTableColumn<Row> {
		/** Its key in `sort`, `widths` and `hidden`. */
		id: string;
		/** The header's text; also the column's name in the columns menu. */
		label: string;
		/** What the column sorts by, and shows when it has no `format` or `cell`. */
		value?: (row: Row) => unknown;
		/** The text shown in place of the raw value (`2h 14m` for seconds). */
		format?: (row: Row) => string;
		/** The cell drawn by the app: a state dot, a chip, a link. */
		cell?: Snippet<[Row]>;
		/** `end` for numbers and times: right-aligned, tabular, and sorted high to low first. */
		align?: 'start' | 'end';
		/**
		 * The column's width in px. Omitted, right-aligned columns fit their widest value and the
		 * others share what's left. A width dragged by the viewer (`widths`) wins over this one.
		 */
		width?: number;
		/** The narrowest it gets, by dragging or when space runs out. Default 64. */
		minWidth?: number;
		/** Sorts on a header click. Default: when it has a `value`. */
		sortable?: boolean;
		/** Listed in the columns menu. Default true; false for the column naming the row. */
		hideable?: boolean;
		/**
		 * Shown once the table is this wide: a breakpoint's width (Tailwind's) or a number of px,
		 * read against the table, not the window, so a sidebar beside it counts. Always shown when
		 * omitted.
		 */
		from?: Breakpoint | number;
		/** What the column holds, said on hovering its header (in place of an ⓘ). */
		hint?: string;
		/**
		 * Hidden while every row (two or more) shows the same value: a site column on a page of
		 * one site's rows says nothing. Read from `format` or `value`; a column with neither (a
		 * `cell` alone) always shows.
		 */
		hideSame?: boolean;
		/** This header cell's content in place of its label and sort button: a column that filters. */
		head?: Snippet<[DataTableColumn<Row>]>;
	}

	/** Tailwind's breakpoints, as widths in px. */
	export const BREAKPOINTS = { sm: 640, md: 768, lg: 1024, xl: 1280, '2xl': 1536 } as const;
	export type Breakpoint = keyof typeof BREAKPOINTS;

	/** The key column (the first that fills) takes its content's width up to this first. */
	const KEY_CAP = '28rem';

	export type DataTableProps<Row> = Omit<HTMLAttributes<HTMLDivElement>, 'children' | 'hidden'> & {
		rows: readonly Row[];
		/** Each row's identity: its key in `selected`. */
		key: (row: Row) => string;
		columns: readonly DataTableColumn<Row>[];
		/** The column sorted on, or null for the rows as given. The table sorts them. */
		sort?: DataTableSort | null;
		/**
		 * The keys of the rows checked. Passing it adds the checkbox column. Keys of rows no longer
		 * in `rows` (hidden by a filter) stay checked, so act on the ones still in your data.
		 */
		selected?: string[];
		/** Widths dragged by the viewer, by column id. Passing it lets headers be dragged. */
		widths?: Record<string, number>;
		/** The column ids hidden. Passing it adds the columns menu at the header's end. */
		hidden?: string[];
		/** Each row is a link to this. */
		href?: (row: Row) => string | undefined;
		/** A click on a row (not on its checkbox or a control in a cell). */
		onrowclick?: (row: Row, event: MouseEvent) => void;
		/** The row's name, for its checkbox and link (screen readers). Default: its key. */
		rowLabel?: (row: Row) => string;
		/** The table's name, for screen readers. */
		label?: string;
		/**
		 * Drawn in place of the rows when there are none: a compact `EmptyState`. The header goes
		 * too, so an empty table is one line. With `onclear`, an empty table says no rows match and
		 * offers Clear filters instead.
		 */
		empty?: Snippet;
		/** Filters (or a search) are in force: an empty table offers to clear them. */
		onclear?: () => void;
		/** Before the first column's content on each row: its icon. With `selected`, the row's
		 * checkbox takes the icon's place while the row is hovered, or once any row is checked. */
		lead?: Snippet<[Row]>;
		/** A row's menu items (`DropdownMenu.Item`s): a ⋯ at the row's end, shown on hover (always,
		 * on a touch screen). */
		menu?: Snippet<[Row]>;
		/** The rows with a menu; the others draw no ⋯ (default every row). */
		hasMenu?: (row: Row) => boolean;
		/** Opens under a row, the table's full width, when its chevron is pressed. */
		expand?: Snippet<[Row]>;
		/** The keys of the rows open (`expand`). Bindable. */
		expanded?: string[];
		/**
		 * Every header cell's content in place of its label and sort button (a table that filters
		 * from its headers). For one column only, give that column its own `head`.
		 */
		head?: Snippet<[DataTableColumn<Row>]>;
		/** Under the rows: Show more, an error. */
		footer?: Snippet;
		/** 32px rows for one-line content; default 36px, Linear's. */
		dense?: boolean;
	};
</script>

<script lang="ts" generics="Row">
	import * as DropdownMenu from '../dropdown-menu/index.js';
	import Checkbox from '../checkbox/Checkbox.svelte';
	import { cellHints, hint } from '../hint/hint.svelte.js';
	import Button from '../button/Button.svelte';
	import EmptyState from '../empty-state/EmptyState.svelte';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import ResizeHandle from './ResizeHandle.svelte';
	import { scrollFade } from './scroll-fade.js';
	import { clickSelect, toggleAll } from './selection.js';
	import { nextSort, sortRows } from './sort.js';

	let {
		rows,
		key,
		columns,
		sort = $bindable(null),
		selected = $bindable(),
		widths = $bindable(),
		hidden = $bindable(),
		href,
		onrowclick,
		rowLabel = key,
		label,
		empty,
		onclear,
		lead,
		menu,
		hasMenu = () => true,
		expand,
		expanded = $bindable([]),
		head,
		footer,
		dense = false,
		class: className,
		...rest
	}: DataTableProps<Row> = $props();

	const MIN_WIDTH = 64;

	/** The table's own width; until measured (the server), a laptop's, so wide columns render. */
	let tableWidth = $state(0);
	/** Sets and maps as their entries, a bigint as its digits: what JSON would drop or refuse. */
	const plain = (_: string, x: unknown) =>
		x instanceof Set || x instanceof Map ? [...x] : typeof x === 'bigint' ? `${x}n` : x;
	/** What a value holds, to compare: a date by its time, an object by its contents. */
	const held = (v: unknown): unknown => {
		if (v instanceof Date) return v.getTime();
		if (typeof v === 'bigint') return `${v}n`;
		return v !== null && typeof v === 'object' ? JSON.stringify(v, plain) : v;
	};
	/**
	 * Every row shows the same in it (and there are two or more rows). Only a column with a
	 * `format` or `value` to read, and no header of its own (its filter would go with it).
	 */
	const same = (c: DataTableColumn<Row>) => {
		if (rows.length < 2 || (!c.format && !c.value) || c.head || head) return false;
		try {
			const shows = (row: Row) => (c.format ? c.format(row) : held(c.value?.(row)));
			const first = shows(rows[0]);
			return rows.every((row) => Object.is(shows(row), first));
		} catch {
			return false;
		}
	};
	/** Why the table itself leaves a column out now, whatever the user chose: for the menu. */
	const dropped = (c: DataTableColumn<Row>): string | null =>
		c.from &&
		(tableWidth || BREAKPOINTS.xl) < (typeof c.from === 'number' ? c.from : BREAKPOINTS[c.from])
			? 'Too narrow'
			: c.hideSame && same(c)
				? 'All the same'
				: null;
	const shown = $derived(columns.filter((c) => !hidden?.includes(c.id) && !dropped(c)));
	/** The column naming the row: the first that fills (no width, not right-aligned). */
	const keyColumn = $derived(
		shown.find((c) => widths?.[c.id] === undefined && !c.width && c.align !== 'end')
	);
	const sortable = (c: DataTableColumn<Row>) => !!c.value && (c.sortable ?? true);
	const sorted = $derived.by(() => {
		const by = columns.find((c) => c.id === sort?.id);
		return sort && by?.value ? sortRows(rows, by.value, sort.desc) : rows;
	});
	const keys = $derived(sorted.map(key));

	const checked = $derived(new Set(selected));
	const allChecked = $derived(keys.length > 0 && keys.every((k) => checked.has(k)));
	const someChecked = $derived(!allChecked && keys.some((k) => checked.has(k)));
	/** The last row clicked: a shift-click selects from it. */
	let anchor: string | null = null;

	function check(k: string, shift: boolean) {
		selected = clickSelect(selected ?? [], keys, k, anchor, shift);
		anchor = k;
	}

	// The grid's tracks: the checkbox, each column shown, then the columns menu. Every row is a
	// subgrid of the table, so a column that fits is as wide as its widest value in any row.
	const track = (c: DataTableColumn<Row>) => {
		const min = c.minWidth ?? MIN_WIDTH;
		const set = widths?.[c.id] ?? c.width;
		if (set !== undefined) return `${Math.max(min, set)}px`;
		// Dates, numbers and times fit their widest value.
		if (c.align === 'end' || rows.some((row) => c.value?.(row) instanceof Date))
			return `minmax(${min}px,max-content)`;
		// The key column is sized before the others share what's left, so it is cut only once
		// they are; past its cap the spare goes to them, beside it.
		if (c === keyColumn) return `fit-content(${KEY_CAP})`;
		return `minmax(${min}px,1fr)`;
	};
	const fills = $derived(shown.some((c) => c !== keyColumn && track(c).endsWith('1fr)')));
	const tracks = $derived(
		[
			selected && !lead && '2.25rem',
			...shown.map(track),
			// With no column taking the spare width, an empty track does, so rows reach the edge.
			!fills && 'minmax(0,1fr)',
			(hidden || menu) && '2.25rem'
		]
			.filter(Boolean)
			.join(' ')
	);

	const open = $derived(new Set(expanded));
	function toggleOpen(k: string) {
		expanded = open.has(k) ? expanded.filter((e) => e !== k) : [...expanded, k];
	}

	function resize(id: string, px: number) {
		widths = { ...widths, [id]: px };
	}

	function resetWidth(id: string) {
		widths = Object.fromEntries(Object.entries(widths ?? {}).filter(([k]) => k !== id));
	}

	function setShown(id: string, on: boolean) {
		const rest = (hidden ?? []).filter((h) => h !== id);
		hidden = on ? rest : [...rest, id];
		// A hidden column can't show or undo its sort, so hiding it lets the sort go.
		if (!on && sort?.id === id) sort = null;
	}

	function cellText(c: DataTableColumn<Row>, row: Row): string {
		if (c.format) return c.format(row);
		const v = c.value?.(row);
		if (v === null || v === undefined) return '';
		if (typeof v === 'number') return v.toLocaleString();
		if (v instanceof Date) return v.toLocaleDateString();
		return String(v);
	}

	/** A cut-off cell carries its full text as a description, which `cellHints` shows. */
	function describeCut(e: PointerEvent) {
		const el = e.target instanceof Element ? e.target.closest('[data-cell-hint]') : null;
		if (!(el instanceof HTMLElement)) return;
		if (el.scrollWidth > el.clientWidth) el.setAttribute('aria-description', el.textContent ?? '');
		else el.removeAttribute('aria-description');
	}

	/** A shift-click on a row selects the range to it, rather than opening it or marking text. */
	function shiftClick(e: MouseEvent, k: string) {
		if (!e.shiftKey || !selected) return;
		// A control in a cell (or the row's checkbox) takes its own shift-click; a focusable
		// ancestor outside the row (a tab panel, a dialog) is not one.
		const row = e.currentTarget as Element;
		const control = (e.target as Element).closest(CONTROL);
		if (
			control &&
			row.contains(control) &&
			control !== row &&
			!control.hasAttribute('data-row-open')
		)
			return;
		e.preventDefault();
		e.stopPropagation();
		check(k, true);
	}

	/** What in a row is a control of its own, above the row's open cover. */
	const CONTROL =
		'a, button, input, select, textarea, label, summary, [role="button"], [role="checkbox"], [contenteditable], [tabindex]';

	const cellClass = (c: DataTableColumn<Row>) => [
		'flex min-w-0 items-center px-2.5 whitespace-nowrap',
		c.align === 'end' && 'justify-end text-right tabular-nums'
	];
	const ROW = 'col-span-full grid grid-cols-subgrid';
	// Checkboxes with a lead icon have no column of their own: each sits in its row's icon slot,
	// shown on hover or focus, for every row once one is checked, and always on touch screens.
	const swap = $derived(!!selected && !!lead);
	const SHOW_ON_ROW =
		'opacity-0 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100';
	const HIDE_ON_ROW =
		'group-focus-within/row:invisible group-hover/row:invisible pointer-coarse:invisible';
	const SHOW_ON_TABLE =
		'opacity-0 group-focus-within/table:opacity-100 group-hover/table:opacity-100 pointer-coarse:opacity-100';
</script>

<!--
	@component
	The dense table: a sticky header, 36px rows (32px `dense`), sorting, selection, resizable and
	hideable columns, columns shown `from` a width, a row's lead icon, ⋯ menu and expansion. Each
	feature turns on when its state is passed: `selected` adds checkboxes, `widths` lets headers
	be dragged, `hidden` adds the columns menu. Give it a height (`min-h-0 flex-1` in a column)
	for the header to stay while the rows scroll.

	```svelte
	<DataTable
		rows={runs}
		key={(r) => r.id}
		columns={[
			{ id: 'name', label: 'Name', value: (r) => r.name, hideable: false },
			{ id: 'state', label: 'State', value: (r) => r.state, cell: stateCell },
			{ id: 'gpus', label: 'GPUs', value: (r) => r.gpus, align: 'end' }
		]}
		bind:sort
		bind:selected
		bind:widths
		bind:hidden
		onrowclick={(run) => (open = run)}
	>
		{#snippet empty()}<EmptyState title="No runs yet" />{/snippet}
	</DataTable>
	```
	Rows carry `data-keyrow`, so `{@attach listKeys()}` on the table moves a j/k cursor over them.
-->
<div
	data-slot="data-table"
	class={cn(
		'overflow-auto text-body data-more:mask-[linear-gradient(to_left,transparent,black_2.5rem)]',
		className
	)}
	{@attach scrollFade}
	bind:clientWidth={tableWidth}
	{...rest}
>
	<div
		class="group/table grid min-w-min"
		style:grid-template-columns={tracks}
		role="table"
		aria-label={label}
	>
		<div
			class={[
				ROW,
				'sticky top-0 z-3 h-9 border-b border-divider bg-background text-small text-muted-foreground'
			]}
			role="row"
			hidden={!sorted.length && !!(empty || onclear) && !head && !columns.some((c) => c.head)}
		>
			{#snippet checkAll(className?: string)}
				<Checkbox
					class={className}
					bind:checked={() => allChecked, () => {}}
					bind:indeterminate={() => someChecked, () => {}}
					disabled={!keys.length}
					aria-label="Select all rows"
					onclick={() => (selected = toggleAll(selected ?? [], keys))}
				/>
			{/snippet}
			{#if selected && !swap}
				<div class="flex items-center pl-3" role="columnheader">{@render checkAll()}</div>
			{/if}
			{#each shown as c, i (c.id)}
				{@const on = sort?.id === c.id}
				<div
					class={['relative', cellClass(c), i === 0 && swap && 'gap-2']}
					data-column={c.id}
					role="columnheader"
					aria-sort={on ? (sort?.desc ? 'descending' : 'ascending') : undefined}
					{@attach hint(c.hint ?? null)}
				>
					{#if i === 0 && swap}
						<span class="grid size-4 flex-none place-items-center">
							{@render checkAll(selected?.length ? undefined : SHOW_ON_TABLE)}
						</span>
					{/if}
					{#if c.head}
						{@render c.head(c)}
					{:else if head}
						{@render head(c)}
					{:else if sortable(c)}
						<button
							type="button"
							class={[
								'group/sort -mx-1 inline-flex min-w-0 items-center gap-1 rounded-xs px-1',
								'hover:text-foreground',
								c.align === 'end' && 'flex-row-reverse',
								on && 'text-foreground'
							]}
							onclick={() => (sort = nextSort(sort, c.id, c.align === 'end'))}
						>
							<span class="truncate">{c.label}</span>
							<Icon
								name={on && !sort?.desc ? 'arrow-up' : 'arrow-down'}
								size="xs"
								class={on ? undefined : 'opacity-0 group-hover/sort:opacity-60'}
							/>
						</button>
					{:else}
						<span class="truncate">{c.label}</span>
					{/if}
					{#if widths}
						<ResizeHandle
							label={c.label}
							width={widths[c.id] ?? c.width}
							min={c.minWidth ?? MIN_WIDTH}
							onresize={(px) => resize(c.id, px)}
							onreset={() => resetWidth(c.id)}
						/>
					{/if}
				</div>
			{/each}
			{#if !fills}<div aria-hidden="true"></div>{/if}
			{#if menu && !hidden}
				<div role="columnheader"><span class="sr-only">Actions</span></div>
			{/if}
			{#if hidden}
				<div class="flex items-center justify-center" role="columnheader">
					<DropdownMenu.Root>
						<DropdownMenu.Trigger
							variant="quiet"
							size="icon-xs"
							icon="columns-3"
							aria-label="Columns"
							{@attach hint('Columns')}
						/>
						<DropdownMenu.Content align="end">
							<DropdownMenu.Group>
								<DropdownMenu.GroupHeading>Columns</DropdownMenu.GroupHeading>
								{#each columns.filter((c) => c.hideable ?? true) as c (c.id)}
									{@const on = !hidden.includes(c.id)}
									{@const why = dropped(c)}
									<!-- A column the table leaves out (narrow, or one value) shows
										unticked, and why. -->
									<DropdownMenu.CheckboxItem
										bind:checked={() => on && !why, (next) => setShown(c.id, next)}
										disabled={!!why || (on && shown.length === 1)}
									>
										{c.label}
										{#if why}<span class="ml-auto pl-3 text-muted-foreground">{why}</span>{/if}
									</DropdownMenu.CheckboxItem>
								{/each}
							</DropdownMenu.Group>
							{#if widths && Object.keys(widths).length}
								<DropdownMenu.Separator />
								<DropdownMenu.Item icon="rotate-ccw" onSelect={() => (widths = {})}>
									Reset widths
								</DropdownMenu.Item>
							{/if}
						</DropdownMenu.Content>
					</DropdownMenu.Root>
				</div>
			{/if}
		</div>
		<div
			class={[ROW, 'text-foreground']}
			role="rowgroup"
			onpointerovercapture={describeCut}
			{@attach cellHints}
		>
			{#each sorted as row (key(row))}
				{@const k = key(row)}
				{@const on = checked.has(k)}
				{@const link = href?.(row)}
				<!-- A shift-click selects a range; the row's checkbox is the focusable way to select. -->
				<!-- svelte-ignore a11y_interactive_supports_focus -->
				<div
					class={[
						ROW,
						'group/row relative items-center border-b border-divider',
						dense ? 'h-8' : 'h-9',
						'data-cursor:shadow-[inset_2px_0_0_var(--ring)]',
						on ? 'bg-selection/50' : 'hover:bg-muted data-cursor:bg-muted',
						// Controls in a cell sit above the row's link (the same list as CONTROL).
						'[&_:is(a,button,input,select,textarea,label,summary,[role=button],[contenteditable],[tabindex]):not([data-row-open])]:relative',
						'[&_:is(a,button,input,select,textarea,label,summary,[role=button],[contenteditable],[tabindex]):not([data-row-open])]:z-1'
					]}
					data-keyrow
					role="row"
					aria-selected={selected ? on : undefined}
					onmousedown={(e) => e.shiftKey && selected && e.preventDefault()}
					onclickcapture={(e) => shiftClick(e, k)}
				>
					{#snippet checkRow(className?: string)}
						<Checkbox
							class={className}
							bind:checked={() => on, () => {}}
							aria-label="Select {rowLabel(row)}"
							onclick={(e) => check(k, e.shiftKey)}
						/>
					{/snippet}
					{#if selected && !swap}
						<div class="flex items-center pl-3" role="cell">{@render checkRow()}</div>
					{/if}
					{#each shown as c, i (c.id)}
						<div class={['overflow-hidden', cellClass(c), i === 0 && 'gap-2']} role="cell">
							{#if i === 0 && expand}
								<button
									type="button"
									class="-ml-1 grid size-5 flex-none place-items-center rounded-xs text-muted-foreground hover:bg-muted hover:text-foreground"
									aria-expanded={open.has(k)}
									aria-label="{open.has(k) ? 'Close' : 'Open'} {rowLabel(row)}"
									onclick={() => toggleOpen(k)}
								>
									<Icon
										name="chevron-right"
										size="xs"
										class={['transition-transform', open.has(k) && 'rotate-90']}
									/>
								</button>
							{/if}
							{#if i === 0 && swap}
								<!-- The icon gives way to the checkbox, which takes its place. -->
								<span class="grid size-4 flex-none place-items-center">
									<span
										class={[
											'col-start-1 row-start-1 flex items-center text-muted-foreground',
											selected?.length ? 'invisible' : HIDE_ON_ROW
										]}
									>
										{@render lead!(row)}
									</span>
									<span class="col-start-1 row-start-1 flex">
										{@render checkRow(selected?.length ? undefined : SHOW_ON_ROW)}
									</span>
								</span>
							{:else if i === 0 && lead}
								<span class="flex flex-none items-center text-muted-foreground">
									{@render lead(row)}
								</span>
							{/if}
							{#if c.cell}
								{@render c.cell(row)}
							{:else}
								<span class="min-w-0 truncate" data-cell-hint>{cellText(c, row)}</span>
							{/if}
							<!-- In the first cell, covering the row (the cells don't position it). -->
							{#if i === 0 && link !== undefined}
								<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved paths -->
								<a
									class="absolute inset-0 focus-visible:-outline-offset-2"
									href={link}
									data-row-open
									aria-label={rowLabel(row)}
									onclick={onrowclick && ((e) => onrowclick(row, e))}
								></a>
								<!-- eslint-enable svelte/no-navigation-without-resolve -->
							{:else if i === 0 && onrowclick}
								<button
									type="button"
									class="absolute inset-0 focus-visible:-outline-offset-2"
									data-row-open
									aria-label={rowLabel(row)}
									onclick={(e) => onrowclick(row, e)}
								></button>
							{/if}
						</div>
					{/each}
					{#if menu}
						{#if !fills}<div aria-hidden="true"></div>{/if}
						<div class="flex items-center justify-center" role="cell">
							{#if hasMenu(row)}
								<DropdownMenu.Root>
									<DropdownMenu.Trigger
										variant="quiet"
										size="icon-xs"
										icon="ellipsis"
										class="opacity-0 group-hover/row:opacity-100 focus-visible:opacity-100 aria-expanded:opacity-100 pointer-coarse:opacity-100"
										aria-label="Actions for {rowLabel(row)}"
									/>
									<DropdownMenu.Content align="end">{@render menu(row)}</DropdownMenu.Content>
								</DropdownMenu.Root>
							{/if}
						</div>
					{/if}
				</div>
				{#if expand && open.has(k)}
					<div class={[ROW, 'border-b border-divider bg-muted/40']} role="row">
						<div class="col-span-full px-3 py-2" role="cell">{@render expand(row)}</div>
					</div>
				{/if}
			{:else}
				{#if onclear}
					<div class={ROW} role="row">
						<div class="col-span-full" role="cell">
							<EmptyState compact title="No rows match these filters">
								{#snippet actions()}
									<Button variant="outline" size="sm" onclick={onclear}>Clear filters</Button>
								{/snippet}
							</EmptyState>
						</div>
					</div>
				{:else if empty}
					<div class={ROW} role="row">
						<div class="col-span-full" role="cell">{@render empty()}</div>
					</div>
				{/if}
			{/each}
		</div>
		{#if footer}
			<div class="col-span-full">{@render footer()}</div>
		{/if}
	</div>
</div>
