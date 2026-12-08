<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface StackProps<T> {
		/** The cards, in order. */
		items: T[];
		/** A card's identity, so it keeps its place when the list changes. */
		key: (item: T) => string;
		/** The index of the card on show. Bind it to read which one that is. */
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
	/** A pointer over the stack, or focus inside it, holds its card. */
	let held = $state(false);

	// A list that got shorter leaves no card past its end on show.
	$effect(() => {
		if (at > items.length - 1) at = Math.max(0, items.length - 1);
	});

	// The next card after `interval`, the first after the last. A card that came on show by a
	// scroll starts the wait again, as `at` changed.
	$effect(() => {
		if (!interval || held || items.length < 2) return;
		const next = (at + 1) % items.length;
		const timer = setTimeout(() => {
			const to = scroller?.children[next] as HTMLElement | undefined;
			scroller?.scrollTo({ top: to?.offsetTop, behavior: reducedMotion() ? 'instant' : 'smooth' });
		}, interval);
		return () => clearTimeout(timer);
	});

	/** The card nearest the top of the box is the one on show. */
	function settle() {
		if (!scroller) return;
		const tops = [...scroller.children].map((c) => (c as HTMLElement).offsetTop);
		const gaps = tops.map((top) => Math.abs(top - scroller!.scrollTop));
		at = Math.max(0, gaps.indexOf(Math.min(...gaps)));
	}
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
	<Stack items={cards} key={(c) => c.id} bind:at interval={20_000} label="Pipelines" />
	```
-->
<div
	data-slot="stack"
	role="group"
	aria-label={label}
	class={cn('relative min-h-0', className)}
	onpointerenter={() => (held = true)}
	onpointerleave={() => (held = false)}
	onfocusin={() => (held = true)}
	onfocusout={() => (held = false)}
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
