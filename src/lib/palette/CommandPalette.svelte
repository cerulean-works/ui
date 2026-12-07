<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { PaletteController } from './controller.svelte.js';

	export interface CommandPaletteProps {
		/** The palette to draw; default the one `setPalette` set. Its `variant` picks the shell. */
		controller?: PaletteController;
		/** Inline: drawn behind the field, for a band on its top edge (position it `absolute`). */
		above?: Snippet;
		class?: string;
	}

	/** Bars of the loading sketch, as widths of the row. */
	const SKETCH = [46, 62, 38, 55, 70];
	/** How long a level loads before its sketch shows: a fast answer never flashes one. */
	const SKETCH_MS = 200;
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import Keys from '../keys/Keys.svelte';
	import * as Dialog from '../dialog/index.js';
	import { cn } from '../utils/index.js';
	import { getPalette } from './controller.svelte.js';
	import type { CommandItem } from './types.js';

	let { controller, above, class: className }: CommandPaletteProps = $props();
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
		const timer = setTimeout(() => (sketchShown = true), SKETCH_MS);
		return () => clearTimeout(timer);
	});

	const announcement = $derived(
		sketching
			? 'Loading'
			: (palette.empty ?? (palette.query.trim() ? `${palette.rows.length} found` : ''))
	);

	// The row in the cursor stays in view as the arrows move it.
	$effect(() => {
		const key = palette.activeKey;
		if (key) document.getElementById(optionId(key))?.scrollIntoView({ block: 'nearest' });
	});

	/** The list's own height, which the box around it eases to. */
	let listHeight = $state(0);

	/** A press anywhere but the field keeps the field's focus, so its keys keep working. */
	function keepFocus(event: PointerEvent) {
		if (!(event.target instanceof Element && event.target.closest('input'))) event.preventDefault();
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
		<ol class="flex min-w-0 flex-none items-center gap-1" aria-label="Levels">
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
	{#if palette.opLabel}
		<span class="flex-none text-body font-medium text-foreground">{palette.opLabel}</span>
	{/if}
{/snippet}

{#snippet field()}
	<input
		bind:value={palette.query}
		class="h-full min-w-0 flex-1 bg-transparent text-large outline-none placeholder:text-faint"
		placeholder={palette.placeholder}
		aria-label={palette.label}
		role="combobox"
		aria-expanded={palette.visible}
		aria-controls={listId}
		aria-autocomplete="list"
		aria-activedescendant={palette.activeKey ? optionId(palette.activeKey) : undefined}
		autocomplete="off"
		spellcheck="false"
		onkeydown={palette.keydown}
		onfocus={palette.peek}
		onblur={palette.variant === 'inline' ? palette.fold : undefined}
	/>
	{#if palette.loading && !sketching}
		<Icon name="loader-circle" size="sm" class="animate-spin text-muted-foreground" />
	{/if}
{/snippet}

{#snippet lead(item: CommandItem)}
	<!-- One column for the icon, the swatch or the tick box, so the labels line up. -->
	<span class="grid size-4 flex-none place-items-center" aria-hidden="true">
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
	<!-- The box eases to the list's height as rows come and go, so nothing snaps. -->
	<div
		class="overflow-hidden transition-[height] duration-(--motion-base) ease-(--motion-ease)"
		style:height={listHeight ? `${listHeight}px` : undefined}
	>
		<div bind:offsetHeight={listHeight}>
			<!-- An input level with no rows draws no list: only its field and footer. -->
			<div
				class="max-h-[min(60vh,28rem)] overflow-y-auto p-1.5"
				hidden={!palette.rows.length && !palette.empty && !sketching}
			>
				{#key palette.stack.length}
					<!-- A level slides in from the side it was entered: in from the right, back from the left. -->
					<div
						class={palette.stack.length || palette.direction < 0 ? 'slide' : undefined}
						style:--slide="{palette.direction * 8}px"
					>
						{#if sketching}
							<div aria-hidden="true" class={[!sketchShown && 'invisible']}>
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
								<div role="group" aria-labelledby="{listId}-{s}">
									<div
										id="{listId}-{s}"
										class="px-2 pt-2 pb-1 text-small font-medium text-muted-foreground"
									>
										{section.name}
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
											{@render lead(item)}
											<span class="flex min-w-0 flex-1 items-center gap-1">
												<span class="truncate">{item.label}</span>
												{#if item.level}
													<Icon name="chevron-right" size="xs" class="flex-none text-faint" />
												{/if}
											</span>
											{#if item.detail}
												<span
													class={[
														'max-w-48 min-w-0 truncate',
														item.danger ? 'text-destructive' : 'text-muted-foreground'
													]}
												>
													{item.detail}
												</span>
											{/if}
											{#if item.checked && !palette.level?.checklist}
												<Icon name="check" size="sm" class="text-foreground" aria-label="Current" />
											{/if}
											{#if row.keys}<Keys keys={row.keys} />{/if}
										</div>
									{/each}
									{#if section.more > 0}
										<div class="flex h-8 items-center pl-8 text-small text-faint">
											{section.more.toLocaleString()} more, type to narrow
										</div>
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
					class={palette.empty
						? 'px-2 py-6 text-center text-body text-muted-foreground'
						: 'sr-only'}
				>
					{announcement}
				</p>
			</div>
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
		{#if palette.secondary}
			<span class="flex items-center gap-1.5">
				{palette.secondary.label}<Keys keys={palette.secondary.keys} />
			</span>
			<span class="h-3.5 w-px bg-divider" aria-hidden="true"></span>
		{/if}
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
			<Dialog.Title class="sr-only">Command palette</Dialog.Title>
			<div class="flex h-12 min-w-0 items-center gap-2 border-b border-divider px-4">
				{@render chips()}
				{@render field()}
			</div>
			{@render list()}
			{@render footer()}
		</Dialog.Content>
	</Dialog.Root>
{:else}
	<div class={cn('relative h-12', className)}>
		{@render above?.()}
		<!-- The surface floats over the page as its rows open, so nothing below moves. -->
		<div
			role="presentation"
			class={[
				'absolute inset-x-0 top-0 z-10 overflow-hidden rounded-lg border bg-popover',
				'text-popover-foreground transition-shadow',
				palette.visible && 'shadow-popover'
			]}
			onpointerdown={keepFocus}
		>
			<label class="flex h-12 min-w-0 cursor-text items-center gap-2 px-3.5">
				<Icon name="search" size="md" class="text-muted-foreground" />
				{@render chips()}
				{@render field()}
			</label>
			<div
				class={[
					'grid transition-[grid-template-rows] duration-(--motion-slow) ease-(--motion-ease)',
					palette.visible ? 'grid-rows-[1fr]' : 'grid-rows-[0fr]'
				]}
				inert={!palette.visible}
			>
				<!-- The rows fade in just behind the height, and out ahead of it, so none is cut
					mid-line by the edge as it moves. -->
				<div class="min-h-0 overflow-hidden">
					<div
						class={[
							'border-t border-divider transition-[opacity,translate]',
							palette.visible
								? 'translate-y-0 opacity-100 delay-100 duration-200 ease-out'
								: '-translate-y-1 opacity-0 duration-100 ease-in'
						]}
					>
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
	@keyframes level-in {
		from {
			opacity: 0;
			translate: var(--slide) 0;
		}
	}
</style>
