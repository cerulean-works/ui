<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { PaletteController } from './controller.svelte.js';

	export interface CommandPaletteProps {
		/** The palette to draw; default the one `setPalette` set. Its `variant` picks the shell. */
		controller?: PaletteController;
		/** Inline: drawn behind the field, for a band on its top edge (position it `absolute`). */
		above?: Snippet;
		/** Bar: before the field (live status), folded away while the rows show. */
		start?: Snippet;
		/** Bar: after the field, folded away while the rows show (places, actions). */
		end?: Snippet;
		class?: string;
	}

	/** Bars of the loading sketch, as widths of the row. */
	const SKETCH = [46, 62, 38, 55, 70];
	/** The list's padding, top and bottom (`p-1.5`), around what it holds. */
	const LIST_PADDING = 12;
	/** How long a level loads before its sketch shows: a fast answer never flashes one. */
	const SKETCH_MS = 200;
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import Keys from '../keys/Keys.svelte';
	import { tick, untrack } from 'svelte';
	import * as Dialog from '../dialog/index.js';
	import { cn } from '../utils/index.js';
	import { TOP_HIT, getPalette } from './controller.svelte.js';
	import type { CommandItem } from './types.js';
	import { words } from '../words/index.js';

	let { controller, above, start, end, class: className }: CommandPaletteProps = $props();
	// Read once: a palette view draws one controller for its life.
	// svelte-ignore state_referenced_locally
	const palette = controller ?? getPalette();

	const uid = $props.id();
	const listId = `${uid}-list`;
	/** A row's element id: its key, made a valid id and unique on the page. */
	const optionId = (key: string) => `${uid}-${key.replace(/\s+/g, '_')}`;

	const sketching = $derived(palette.loading && palette.rows.length === 0);
	let sketchShown = $state(false);
	$effect(() => {
		if (!sketching) return void (sketchShown = false);
		// In the bar a level entered keeps the list's height: its sketch fills it at once.
		const at = palette.variant === 'bar' && measuredOpen ? 0 : SKETCH_MS;
		const timer = setTimeout(() => (sketchShown = true), at);
		return () => clearTimeout(timer);
	});

	/** A search still out after 300ms shows its spinner; a quick one shows nothing (no flicker
	 * on every key). */
	let spinning = $state(false);
	$effect(() => {
		if (!palette.loading) return void (spinning = false);
		const timer = setTimeout(() => (spinning = true), 300);
		return () => clearTimeout(timer);
	});

	const announcement = $derived(
		sketching
			? words().loading
			: (palette.empty ?? (palette.query.trim() ? words().found(palette.rows.length) : ''))
	);

	let scroller = $state<HTMLElement>();
	/** The height of what the list holds; 0 until measured, when the list takes it unanimated. */
	let contentHeight = $state(0);
	/**
	 * The bar's list height, its rows' own, kept as it was until they are measured again: never
	 * the cap or nothing for a frame. It changes at once, rows in place, and the clip around it
	 * (`rowsHeight`, anchored to the field) eases its edge: opening, typing (Harry, 2026-12-22:
	 * no empty band over a narrowed list), a level, rows that arrive, closing. A pending answer
	 * holds it, the level's sketch shown inside, so it eases once when the rows come.
	 */
	let held = $state(0);
	let rowsHeight = $state(0);
	let rowsInner: HTMLElement | undefined = $state();
	// After the list's height is set (an effect runs once the DOM has it), the clip's target is
	// read at once: no ResizeObserver nested around the content's, which loops.
	$effect(() => {
		void held;
		void palette.level;
		void palette.open;
		void contentHeight;
		if (palette.variant === 'bar' && rowsInner) rowsHeight = rowsInner.offsetHeight;
	});
	let content: HTMLElement | undefined = $state();
	let wasOpen = false;
	/** The list was measured since this opening: a level entered now keeps its height. */
	let measuredOpen = false;
	$effect(() => {
		if (palette.variant !== 'bar') return;
		const open = palette.open;
		void palette.level;
		void palette.rows;
		void contentHeight; // a late resize (a font, a wrapped row) measures again
		if (!open) {
			wasOpen = false;
			measuredOpen = false;
			return;
		}
		const opening = !wasOpen;
		wasOpen = true;
		// A pending answer (a search over rows shown, a level loading) keeps the height; a list
		// with nothing in it yet (opened straight into a loading level) takes its own.
		if (palette.loading && held > LIST_PADDING && !opening) return;
		// Effects run once the DOM is updated: the rows are laid out, so this is their height now.
		// The content is measured, not the list, so the list's own height (still the last) is where
		// an ease starts.
		const measured = untrack(() => content);
		// No rows yet (a level loading, its sketch not shown): its padding alone, never the cap.
		if (measured) held = measured.offsetHeight + LIST_PADDING;
		measuredOpen = held > LIST_PADDING;
	});
	/** The list was scrolled since the last search: the next one starts it at the top. */
	let scrolled = false;
	let lastQuery = palette.query;
	$effect(() => {
		// A new search puts the cursor on the first row: back to the top, without reading layout.
		if (palette.query === lastQuery) return;
		lastQuery = palette.query;
		if (scrolled && scroller) scroller.scrollTop = 0;
		scrolled = false;
	});

	/**
	 * The field's keys. A key that moves the cursor without searching (the arrows, a level in or
	 * out, a row removed) scrolls its row into view; a key that searches scrolls nothing, so typing
	 * never forces a layout.
	 */
	function keydown(event: KeyboardEvent) {
		const before = palette.activeKey;
		const query = palette.query;
		const level = palette.level;
		if (!palette.keydown(event)) return;
		if (palette.activeKey === before) return;
		// A search scrolls nothing; a level opened from one (Tab) lands on its match, scrolled to.
		if (palette.query !== query && palette.level === level) return;
		const leveled = palette.level !== level;
		void tick().then(() => {
			const key = palette.activeKey;
			const row = key ? document.getElementById(optionId(key)) : null;
			if (!row || !scroller) return;
			if (!leveled) return row.scrollIntoView({ block: 'nearest' });
			// A level in or out changes the list's height as it eases: scrolled once, for the height
			// it eases to, so the rows don't shift with every frame of it.
			const final = Math.min(
				parseFloat(getComputedStyle(scroller).maxHeight) || Infinity,
				(content?.offsetHeight ?? 0) + LIST_PADDING
			);
			const top = row.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
			const at = top + scroller.scrollTop;
			if (top < 0) scroller.scrollTop = at - LIST_PADDING / 2;
			else if (top + row.offsetHeight > final)
				scroller.scrollTop = at + row.offsetHeight - final + LIST_PADDING / 2;
		});
	}

	/** A detail every row of a section repeats says nothing: the section drops it. */
	function repeated(rows: { item: CommandItem }[]): boolean {
		return rows.length > 1 && rows.every((r) => r.item.detail === rows[0].item.detail);
	}

	/** The secondary hint last shown, kept while it fades out. */
	let lastSecondary = $state(palette.secondary);
	$effect(() => {
		if (palette.secondary) lastSecondary = palette.secondary;
	});

	/** A press anywhere but the field keeps the field's focus, so its keys keep working. */
	function keepFocus(event: PointerEvent) {
		if (!(event.target instanceof Element && event.target.closest('input'))) event.preventDefault();
	}

	let input = $state<HTMLInputElement>();
	let shell = $state<HTMLElement>();
	/**
	 * The bar, open: the field takes focus and a press outside closes it (a bar, not a modal: no
	 * trap). Closed, focus goes back where it was, so ⌘ K and Escape leave the page as it was.
	 */
	$effect(() => {
		if (palette.variant !== 'bar' || !palette.open) return;
		const before = untrack(() =>
			document.activeElement instanceof HTMLElement && document.activeElement !== input
				? document.activeElement
				: null
		);
		input?.focus();
		const away = (event: PointerEvent) => {
			if (!shell?.contains(event.target as Node)) palette.close();
		};
		document.addEventListener('pointerdown', away, true);
		return () => {
			document.removeEventListener('pointerdown', away, true);
			if (document.activeElement !== input) return;
			input?.blur();
			if (before?.isConnected) before.focus();
		};
	});

	/** The bar's field, focused while closed (a click, Tab): it opens. */
	function opened() {
		if (palette.variant === 'bar') {
			if (!palette.open) palette.show();
		} else palette.peek();
	}
</script>

<!--
	@component
	The command palette: a view over a `PaletteController`, which holds every rule (search,
	levels, keys). The dialog opens at 18vh on ⌘ K; the inline variant is a field on a page whose
	rows open under it. Set up once in the root layout:

	```svelte
	<script lang="ts">
		const keymap = setKeymap(new Keymap({ navigate: (href) => goto(href), places, shortcuts }));
		const palette = setPalette(new PaletteController({ keymap }));
	</script>

	<KeyboardLayer onpalette={() => palette.toggle()} />
	<CommandPalette />
	```
-->
{#snippet chips()}
	{#if palette.stack.length}
		<ol class="flex min-w-0 flex-none items-center gap-1" aria-label={words().levels}>
			{#each palette.stack as level, i (i)}
				<li
					class="flex h-6 max-w-40 items-center gap-0.5 rounded-sm bg-muted pr-1 pl-1.5 text-small text-subtle"
				>
					<span class="truncate">{level.label}</span>
					<Icon name="chevron-right" size="xs" class="text-faint" />
				</li>
			{/each}
		</ol>
	{/if}
	{#if palette.scope}
		<!-- The group a scope character keeps the search to; Backspace on the empty field drops it. -->
		<span
			class="flex h-6 flex-none items-center rounded-sm bg-muted px-1.5 text-small text-subtle"
			data-palette-scope
		>
			{palette.scope}
		</span>
	{/if}
	{#if palette.opLabel}
		<span class="flex-none text-body font-medium text-foreground">{palette.opLabel}</span>
	{/if}
{/snippet}

{#snippet field()}
	<input
		bind:this={input}
		bind:value={palette.field}
		class={[
			'h-full min-w-0 flex-1 bg-transparent text-ellipsis outline-none placeholder:text-faint',
			palette.variant === 'bar' ? 'text-body' : 'text-large'
		]}
		placeholder={palette.placeholder}
		aria-label={palette.label}
		role="combobox"
		aria-expanded={palette.visible}
		aria-controls={listId}
		aria-autocomplete="list"
		aria-activedescendant={palette.activeKey ? optionId(palette.activeKey) : undefined}
		autocomplete="off"
		spellcheck="false"
		onkeydown={keydown}
		onfocus={opened}
		onblur={palette.variant === 'inline' ? palette.fold : undefined}
	/>
	<!-- Inline, the beam across the field's top edge says it is loading instead. -->
	{#if spinning && !sketching && palette.variant !== 'inline'}
		<Icon name="loader-circle" size="sm" class="animate-spin text-muted-foreground" />
	{/if}
{/snippet}

{#snippet lead(item: CommandItem, gutter: boolean)}
	<!-- One column for the icon, the swatch or the tick box, so the labels line up; a section
		with none of them has no column. -->
	<span
		class={['grid size-4 flex-none place-items-center', !gutter && 'hidden']}
		aria-hidden="true"
	>
		{#if palette.level?.checklist && item.checked !== undefined}
			<span
				class={[
					'grid size-3.5 place-items-center rounded-xs border',
					item.checked
						? 'border-primary bg-primary text-primary-foreground'
						: 'border-faint bg-background'
				]}
			>
				{#if item.checked}<Icon name="check" size="xs" />{/if}
			</span>
		{:else if item.color}
			<span class="size-2 rounded-xs" style:background={item.color}></span>
		{:else if item.icon}
			<Icon name={item.icon} size="sm" class={item.danger ? undefined : 'text-muted-foreground'} />
		{/if}
	</span>
{/snippet}

{#snippet list()}
	<!-- The list is as tall as its rows, up to its cap. In the dialog it eases to each new height
		as typing narrows it (Harry, 2026-12-22); in the bar it changes at once and the clip around
		it eases (the script above). The rows paint in the key's frame. An input level draws none. -->
	<div
		bind:this={scroller}
		onscroll={() => (scrolled = true)}
		class={[
			'max-h-[min(60vh,28rem)] overflow-y-auto p-1.5',
			palette.variant === 'bar' && 'flex flex-col',
			palette.variant !== 'bar' && contentHeight && 'transition-[height] duration-(--motion-fast)'
		]}
		style:height={palette.variant === 'bar'
			? held
				? `min(60vh, 28rem, ${held}px)`
				: palette.rows.length || sketching
					? 'min(60vh, 28rem)'
					: '6rem'
			: contentHeight
				? `${contentHeight + LIST_PADDING}px`
				: undefined}
		hidden={!palette.rows.length && !palette.empty && !sketching}
	>
		<!-- What the list holds, measured as it changes (a ResizeObserver: no layout read per key). -->
		<div
			bind:this={content}
			bind:clientHeight={contentHeight}
			class={[palette.variant === 'bar' && 'mt-auto']}
		>
			{#key palette.stack.length}
				<!-- A level slides in from the side it was entered: in from the right, back from the
					left. -->
				<!-- In the bar, a few rows sit at the list's foot, by the field, not far above it. -->
				<div
					class={[(palette.stack.length || palette.direction < 0) && 'slide']}
					style:--slide="{palette.direction * 8}px"
				>
					{#if sketching}
						<!-- Until it shows it takes no room: the list is its padding alone, then grows to it. -->
						<div aria-hidden="true" class={[!sketchShown && 'hidden']}>
							<div class="px-2 pt-2 pb-1">
								<span class="block h-2 w-12 rounded-full bg-muted"></span>
							</div>
							{#each SKETCH as width, i (i)}
								<div class="flex h-8 items-center gap-2 px-2">
									<span class="size-4 flex-none rounded-xs bg-muted"></span>
									<span class="h-2.5 rounded-full bg-muted" style:width="{width}%"></span>
								</div>
							{/each}
						</div>
					{/if}
					<div id={listId} role="listbox" aria-label={palette.label}>
						{#each palette.sections as section, s (section.name)}
							{@const sameDetail = repeated(section.rows)}
							{@const gutter =
								!!palette.level?.checklist || section.rows.some((r) => r.item.icon || r.item.color)}
							<div role="group" aria-labelledby="{listId}-{s}">
								<div
									id="{listId}-{s}"
									class="px-2 pt-2 pb-1 text-small font-medium text-muted-foreground"
								>
									{section.name === TOP_HIT ? words().topHit : section.name}
								</div>
								{#each section.rows as row (row.key)}
									{@const item = row.item}
									<!-- Keys come through the field (aria-activedescendant); the pointer, here. -->
									<!-- svelte-ignore a11y_click_events_have_key_events -->
									<div
										id={optionId(row.key)}
										role="option"
										tabindex="-1"
										aria-selected={row.key === palette.activeKey}
										aria-disabled={item.disabled || undefined}
										aria-checked={palette.level?.checklist ? !!item.checked : undefined}
										class={[
											'flex h-8 items-center gap-2 rounded-md px-2 text-body',
											row.key === palette.activeKey &&
												(item.danger ? 'bg-destructive/10' : 'bg-foreground/7'),
											item.danger ? 'text-destructive' : 'text-foreground',
											item.disabled ? 'opacity-50' : 'cursor-pointer'
										]}
										onpointermove={() => palette.hover(row)}
										onclick={() => palette.choose(row)}
									>
										{@render lead(item, gutter)}
										<span class="flex min-w-0 flex-1 items-center gap-1">
											<span class="truncate">{item.label}</span>
											<!-- Only the row in the cursor says it opens: Tab goes inside it. -->
											{#if item.level && row.key === palette.activeKey}
												<Icon name="chevron-right" size="xs" class="flex-none text-faint" />
											{/if}
										</span>
										{#if item.detail && !sameDetail}
											<span class="max-w-48 min-w-0 truncate text-muted-foreground">
												{item.detail}
											</span>
										{/if}
										{#if item.checked && !palette.level?.checklist}
											<Icon
												name="check"
												size="sm"
												class="text-foreground"
												aria-label={words().current}
											/>
										{/if}
										{#if row.keys}<Keys keys={row.keys} />{/if}
									</div>
								{/each}
								{#if section.more > 0}
									<!-- Off the keyboard's path: typing narrows faster than arrows reach. -->
									<button
										type="button"
										tabindex="-1"
										class="flex h-8 w-full items-center rounded-sm pl-8 text-left text-small text-faint hover:bg-muted hover:text-subtle"
										onpointerdown={(e) => e.preventDefault()}
										onclick={() => palette.showAll(section.name)}
									>
										{words().showAll((section.rows.length + section.more).toLocaleString('en-US'))}
									</button>
								{/if}
							</div>
						{/each}
					</div>
				</div>
			{/key}
			<!-- Said as it changes: what's loading, how many rows match, or that none do. Shown only
			when none do; it sits outside the list box, which holds only rows. -->
			<p
				role="status"
				class={palette.empty ? 'px-2 py-6 text-center text-body text-muted-foreground' : 'sr-only'}
			>
				{announcement}
			</p>
		</div>
	</div>
{/snippet}

{#snippet footer()}
	<div
		class="flex h-9 items-center gap-3 border-t border-divider px-3 text-small text-muted-foreground"
	>
		<span class="flex min-w-0 flex-1 items-center gap-1.5">
			{#if palette.back}<Keys keys={palette.back.keys} />{palette.back.label}{/if}
		</span>
		<!-- Kept in place and faded, so the primary hint never jumps sideways as it comes and goes. -->
		<span
			class={[
				'flex items-center gap-1.5 transition-opacity duration-(--motion-base)',
				!palette.secondary && 'opacity-0'
			]}
			aria-hidden={!palette.secondary}
		>
			{#if palette.secondary}
				{palette.secondary.label}<Keys keys={palette.secondary.keys} />
			{:else if lastSecondary}
				{lastSecondary.label}<Keys keys={lastSecondary.keys} />
			{/if}
		</span>
		<span
			class={[
				'h-3.5 w-px bg-divider transition-opacity duration-(--motion-base)',
				!palette.secondary && 'opacity-0'
			]}
			aria-hidden="true"
		></span>
		<span class="flex items-center gap-1.5 text-foreground">
			{palette.primary.label}<Keys keys={palette.primary.keys} />
		</span>
	</div>
{/snippet}

{#if palette.variant === 'dialog'}
	<Dialog.Root bind:open={palette.open}>
		<!-- Escape is the field's: it clears, then goes up, then closes (the controller's order). -->
		<Dialog.Content
			showCloseButton={false}
			onEscapeKeydown={(e) => e.preventDefault()}
			class={cn('top-[18vh] max-w-xl translate-y-0 gap-0 overflow-hidden p-0', className)}
			onpointerdown={keepFocus}
		>
			<Dialog.Title class="sr-only">{words().commandPalette}</Dialog.Title>
			<div class="flex h-12 min-w-0 items-center gap-2 border-b border-divider px-4">
				{@render chips()}
				{@render field()}
			</div>
			{@render list()}
			{@render footer()}
		</Dialog.Content>
	</Dialog.Root>
{:else if palette.variant === 'bar'}
	<!-- One surface: the rows open above the 44px field row and fold back into it. -->
	<div
		bind:this={shell}
		role="presentation"
		data-palette-bar
		data-open={palette.open || undefined}
		class={cn(
			'flex flex-col overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-popover',
			className
		)}
		onpointerdown={(e) => palette.open && keepFocus(e)}
		onfocusout={(e) => {
			// Focus taken to the page (⇧ Tab) folds the rows; leaving the window keeps them.
			const to = e.relatedTarget;
			if (palette.open && to instanceof Node && !shell?.contains(to)) palette.close();
		}}
	>
		<!-- A clip anchored to the field: the rows take their place in the key's frame and only its
			top edge eases, opening, closing, and whenever the list grows or shrinks. -->
		<div
			class="rows flex flex-col justify-end overflow-hidden"
			inert={!palette.open}
			style:height="{palette.open ? rowsHeight : 0}px"
		>
			<div class="flex-none border-b border-divider" bind:this={rowsInner}>
				{@render list()}
				{@render footer()}
			</div>
		</div>
		<div class="flex h-11 min-w-0 flex-none items-center gap-1 px-1.5">
			{#if start}
				<div class="fold flex flex-none items-center overflow-hidden" inert={palette.open}>
					{@render start()}
				</div>
			{/if}
			<label class="flex h-8 min-w-0 flex-1 cursor-text items-center gap-2 px-1.5">
				<Icon name="search" size="sm" class="text-muted-foreground" />
				{@render chips()}
				{@render field()}
				{#if !palette.open}<Keys keys="⌘ K" class="max-sm:hidden" />{/if}
			</label>
			{#if end}
				<div class="fold flex flex-none items-center gap-0.5 overflow-hidden" inert={palette.open}>
					<span class="mx-1 h-5 w-px bg-divider" aria-hidden="true"></span>
					{@render end()}
				</div>
			{/if}
		</div>
	</div>
{:else}
	<div class={cn('relative h-12', className)}>
		{@render above?.()}
		<!-- The surface floats over the page as its rows open, so nothing below moves. -->
		<div
			role="presentation"
			data-palette-surface
			class={[
				'absolute inset-x-0 top-0 z-10 overflow-hidden rounded-lg border bg-popover',
				'text-popover-foreground transition-[box-shadow,border-color]',
				palette.visible ? 'shadow-popover' : 'focus-within:border-link/30 focus-within:shadow-glow'
			]}
			onpointerdown={keepFocus}
		>
			<!-- The top edge: a light crosses it once on focus, and keeps crossing while a level
				loads. -->
			<span class="edge" data-loading={palette.loading || undefined} aria-hidden="true">
				<span class="beam"></span>
			</span>
			<label class="flex h-12 min-w-0 cursor-text items-center gap-2 px-3.5">
				<Icon name="search" size="md" class="text-muted-foreground" />
				{@render chips()}
				{@render field()}
			</label>
			<div
				class={['grid', palette.visible ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]']}
				inert={!palette.visible}
			>
				<!-- The rows show in the frame the first key paints, as the dialog's do. -->
				<div class="min-h-0 overflow-hidden">
					<div class="border-t border-divider">
						{@render list()}
						{@render footer()}
					</div>
				</div>
			</div>
		</div>
	</div>
{/if}

<style>
	/* A plain cubic ease-out: the token's curve covers most of 8px in the first frames, which
		reads as a jolt on a move this short. */
	.slide {
		animation: level-in var(--motion-fast) cubic-bezier(0.215, 0.61, 0.355, 1);
	}
	.edge {
		position: absolute;
		inset: 0 0 auto;
		z-index: 1;
		height: 1.5px;
		overflow: hidden;
		pointer-events: none;
	}
	.beam {
		position: absolute;
		inset-block: 0;
		left: 0;
		width: 35%;
		opacity: 0;
		background: linear-gradient(
			90deg,
			transparent,
			var(--link) 45%,
			color-mix(in oklab, var(--link) 55%, white) 55%,
			transparent
		);
	}
	/* Once per focus: it plays as focus comes in and resets when it leaves. */
	[data-palette-surface]:focus-within .beam {
		animation: cross 850ms cubic-bezier(0.25, 0.75, 0.35, 1) both;
	}
	/* While a level loads it keeps crossing, evenly, until the rows arrive. */
	.edge[data-loading] .beam {
		animation: cross 1300ms cubic-bezier(0.45, 0, 0.55, 1) infinite;
	}
	@keyframes cross {
		0% {
			transform: translateX(-100%);
			opacity: 0;
		}
		15%,
		80% {
			opacity: 1;
		}
		100% {
			transform: translateX(290%);
			opacity: 0;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		/* Still says it is waiting, without the motion. */
		.edge[data-loading] .beam {
			animation: none;
			width: 100%;
			opacity: 0.5;
		}
	}
	/* The bar opens and closes in 140ms: key to settled measures about 20ms more (a frame to
		start, one to see it end), so 150 to 170ms as Linear's palette (171ms in, 145ms out). */
	[data-palette-bar] {
		--bar-motion: 140ms;
	}
	[data-palette-bar] .rows {
		opacity: 0;
		transition:
			height var(--bar-motion) var(--motion-ease),
			opacity var(--bar-motion) var(--motion-ease);
	}
	[data-palette-bar][data-open] .rows {
		opacity: 1;
	}
	/* Status, places and actions fold away while the rows show, so the field has the row. */
	[data-palette-bar] .fold {
		max-width: 24rem;
		transition:
			max-width var(--bar-motion) var(--motion-ease),
			opacity var(--motion-fast) var(--motion-ease);
	}
	[data-palette-bar][data-open] .fold {
		max-width: 0;
		opacity: 0;
	}
	/* No fade: the new rows show in the key's frame, never a blank panel for a frame. */
	@keyframes level-in {
		from {
			translate: var(--slide) 0;
		}
	}
</style>
