<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface StackProps<T> {
		/** The cards, in order. */
		items: T[];
		/** A card's identity, so it keeps its place when the list changes. */
		key: (item: T) => string;
		/** The index of the card on show, read from where the stack is scrolled: bind it to read. */
		at?: number;
		/** How long a card shows before the next takes its place, in ms. `0` never switches. */
		interval?: number;
		/** What the stack holds, for a screen reader. */
		label?: string;
		/** Classes for the box the cards share; it needs a height. */
		class?: string;
		/** One card's content. */
		card: Snippet<[T]>;
	}
</script>

<script lang="ts" generics="T">
	import { cn } from '../utils/index.js';
	import { reducedMotion } from '../motion/index.js';

	let {
		items,
		key,
		at = $bindable(0),
		interval = 8000,
		label,
		class: className,
		card
	}: StackProps<T> = $props();

	let scroller = $state<HTMLDivElement>();
	/** A pointer over the stack holds its card, and so does focus inside it. */
	let hovered = $state(false);
	let focused = $state(false);
	/** How many cards: a new list of the same cards does not start the wait again. */
	const count = $derived(items.length);

	/** The card nearest the top of the box is the one on show. */
	function settle() {
		if (!scroller) return;
		const tops = [...scroller.children].map((c) => (c as HTMLElement).offsetTop);
		const gaps = tops.map((top) => Math.abs(top - scroller!.scrollTop));
		at = Math.max(0, gaps.indexOf(Math.min(...gaps)));
	}

	// `at` is read from where the box is scrolled, from the start and whenever the cards change.
	$effect(() => {
		if (count >= 0) settle();
	});

	// The next card after `interval`, the first after the last. A card that came on show by a
	// scroll starts the wait again; a parent passing the same values anew does not, as the wait
	// and the card are read through `$derived`.
	const wait = $derived(hovered || focused || count < 2 ? 0 : interval);
	const next = $derived((at + 1) % count);
	/** Counts the turns taken, so a turn that moved nothing (a hidden stack) still starts the next. */
	let turn = $state(0);
	$effect(() => {
		if (!wait || turn < 0) return;
		const to = next;
		const timer = setTimeout(() => {
			const card = scroller?.children[to] as HTMLElement | undefined;
			scroller?.scrollTo({
				top: card?.offsetTop,
				behavior: reducedMotion() ? 'instant' : 'smooth'
			});
			turn += 1;
		}, wait);
		return () => clearTimeout(timer);
	});
</script>

<!--
	@component
	Several cards in one place, one on show, like a phone's widget stack: they switch by
	themselves every `interval`, and a wheel, a swipe or the arrow keys scroll through them,
	landing on a card. A pointer over the stack or focus inside it holds the card. Marks on the
	right edge say how many there are and which is on show; one card alone shows none.

	```svelte
	<Stack items={cards} key={(c) => c.id} class="h-48">
		{#snippet card(c)}<Summary {...c} />{/snippet}
	</Stack>
	<Stack items={cards} key={(c) => c.id} bind:at interval={20_000} label="Pipelines" {card} />
	```
-->
<div
	data-slot="stack"
	role="group"
	aria-label={label}
	class={cn('relative min-h-0', className)}
	onpointerenter={() => (hovered = true)}
	onpointerleave={() => (hovered = false)}
	onfocusin={() => (focused = true)}
	onfocusout={() => (focused = false)}
>
	<!-- Focusable while it scrolls, so the arrow keys move through the cards. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<div
		bind:this={scroller}
		data-slot="stack-cards"
		tabindex={items.length > 1 ? 0 : undefined}
		class={cn(
			'relative flex h-full snap-y snap-mandatory flex-col gap-4 overflow-y-auto',
			'overscroll-contain',
			'[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
		)}
		onscroll={settle}
	>
		{#each items as item (key(item))}
			<div data-slot="stack-card" class="h-full min-h-0 flex-none snap-start snap-always">
				{@render card(item)}
			</div>
		{/each}
	</div>
	{#if items.length > 1}
		<div
			data-slot="stack-marks"
			aria-hidden="true"
			class="pointer-events-none absolute top-1/2 right-1 flex -translate-y-1/2 flex-col gap-1"
		>
			{#each items as item, k (key(item))}
				<span
					data-on={k === at ? '' : undefined}
					class={cn(
						'w-1 rounded-full bg-faint transition-[height,background-color]',
						'duration-(--motion-slow) ease-(--motion-ease)',
						k === at ? 'h-3 bg-foreground' : 'h-1'
					)}
				></span>
			{/each}
		</div>
	{/if}
</div>
