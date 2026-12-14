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
		/** Which way the cards lie and scroll: stacked (`y`) or side by side (`x`). */
		axis?: 'x' | 'y';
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
	import { EASE, MOTION, reducedMotion } from '../motion/index.js';

	let {
		items,
		key,
		at = $bindable(0),
		interval = 8000,
		axis = 'y',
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

	/** The card nearest the start of the box (its top, or its left side) is the one on show. */
	function settle() {
		if (!scroller) return;
		const x = axis === 'x';
		const starts = [...scroller.children].map((c) =>
			x ? (c as HTMLElement).offsetLeft : (c as HTMLElement).offsetTop
		);
		const scrolled = x ? scroller.scrollLeft : scroller.scrollTop;
		const gaps = starts.map((start) => Math.abs(start - scrolled));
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
		const timer = setTimeout(async () => {
			const card = scroller?.children[to] as HTMLElement | undefined;
			const place = axis === 'x' ? { left: card?.offsetLeft } : { top: card?.offsetTop };
			if (reducedMotion()) {
				// Less motion: the next card at once, on the same clock.
				scroller?.scrollTo({ ...place, behavior: 'instant' });
			} else if (to === 0 && scroller) {
				// Back to the first card: a fade in place, never a sweep back past every card.
				const fade = { duration: MOTION.base, easing: EASE };
				const out = scroller.animate([{ opacity: 1 }, { opacity: 0 }], {
					...fade,
					fill: 'forwards'
				});
				await out.finished;
				scroller.scrollTo({ ...place, behavior: 'instant' });
				scroller.animate([{ opacity: 0 }, { opacity: 1 }], fade);
				out.cancel();
			} else {
				scroller?.scrollTo({ ...place, behavior: 'smooth' });
			}
			turn += 1;
		}, wait);
		return () => clearTimeout(timer);
	});
</script>

<!--
	@component
	Several cards in one place, one on show, like a phone's widget stack: they switch by
	themselves every `interval` (after the last card the first fades back in place; with less
	motion asked for, each comes at once), and a wheel, a swipe or the up and down keys scroll through them,
	landing on a card. With `axis="x"` the cards lie side by side: a sideways swipe, a wheel with
	Shift and the left and right keys move them. A pointer over the stack or focus inside it holds
	the card. Marks on the right edge (the bottom edge with `axis="x"`) say how many there are and
	which is on show; one card alone shows none.

	```svelte
	<Stack items={cards} key={(c) => c.id} class="h-48">
		{#snippet card(c)}<Summary {...c} />{/snippet}
	</Stack>
	<Stack items={cards} key={(c) => c.id} bind:at interval={20_000} label="Pipelines" {card} />
	<Stack items={cards} key={(c) => c.id} axis="x" class="h-48" {card} />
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
			'relative flex h-full snap-mandatory gap-4 overscroll-contain',
			axis === 'x'
				? 'snap-x flex-row overflow-x-auto overflow-y-hidden'
				: 'snap-y flex-col overflow-x-hidden overflow-y-auto',
			'[scrollbar-width:none] [&::-webkit-scrollbar]:hidden'
		)}
		onscroll={settle}
	>
		{#each items as item (key(item))}
			<div
				data-slot="stack-card"
				class={cn(
					'h-full min-h-0 flex-none snap-start snap-always',
					axis === 'x' && 'w-full min-w-0'
				)}
			>
				{@render card(item)}
			</div>
		{/each}
	</div>
	{#if items.length > 1}
		<div
			data-slot="stack-marks"
			aria-hidden="true"
			class={cn(
				'pointer-events-none absolute flex gap-1',
				axis === 'x'
					? 'bottom-1 left-1/2 -translate-x-1/2 flex-row'
					: 'top-1/2 right-1 -translate-y-1/2 flex-col'
			)}
		>
			{#each items as item, k (key(item))}
				<span
					data-on={k === at ? '' : undefined}
					class={cn(
						'rounded-full bg-faint transition-[height,width,background-color]',
						'duration-(--motion-slow) ease-(--motion-ease)',
						axis === 'x' ? ['h-1', k === at ? 'w-3' : 'w-1'] : ['w-1', k === at ? 'h-3' : 'h-1'],
						k === at && 'bg-foreground'
					)}
				></span>
			{/each}
		</div>
	{/if}
</div>
