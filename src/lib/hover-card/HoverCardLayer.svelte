<script lang="ts">
	import { tick } from 'svelte';
	import * as Popover from '../popover/index.js';
	import { tip } from '../hint/hint.svelte.js';
	import { closeCard, insideCard, refocus, shown } from './card.svelte.js';

	let box = $state<HTMLElement | null>(null);
	let innerWidth = $state(0);
	let innerHeight = $state(0);
	let place = $state({ left: 0, top: 0 });

	/** The gap between the element and the card. */
	const GAP = 6;
	/** The card keeps this far from the window's edges. */
	const EDGE = 8;

	// Under the element, its left edges in line; above it when there is no room below (near the
	// window's foot), and pulled in from the right edge. `side`: past its table row's end (or
	// right of it, or left without room), top edges in line, pulled up from the foot. Placed in the frame it is drawn in.
	$effect(() => {
		const owner = shown.owner;
		if (!owner || shown.pinned || !box) return;
		void shown.arg;
		void moved;
		const at = owner.getBoundingClientRect();
		const width = box.offsetWidth;
		const height = box.offsetHeight;
		const within = (value: number, size: number, room: number) =>
			Math.max(EDGE, Math.min(value, room - EDGE - size));
		if (shown.side) {
			// Past the row's end when it fits, so no column of the table is covered; else beside
			// the cell, else left of it.
			const row = owner.closest('tr')?.getBoundingClientRect().right ?? at.right;
			const fits = (x: number) => x + GAP + width <= innerWidth - EDGE;
			const left = fits(row)
				? row + GAP
				: fits(at.right)
					? at.right + GAP
					: Math.max(EDGE, at.left - GAP - width);
			place = { left, top: within(at.top - 4, height, innerHeight) };
			return;
		}
		const below = at.bottom + GAP + height <= innerHeight - EDGE;
		place = {
			left: within(at.left, width, innerWidth),
			top: below ? at.bottom + GAP : Math.max(EDGE, at.top - GAP - height)
		};
	});

	// A hint taking over (the pointer moved onto a hinted control) closes a card left behind.
	$effect(() => {
		if (tip.owner && shown.owner && !shown.inside && !shown.pinned) closeCard();
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.key === 'Escape' && shown.owner && !shown.pinned) {
			event.stopPropagation();
			closeCard();
		}
	}

	function onpointerdown(event: PointerEvent) {
		if (!shown.owner || shown.pinned) return;
		const target = event.target as Node;
		if (!box?.contains(target) && !shown.owner.contains(target)) closeCard();
	}

	/** Tab out of a pinned card: it closes and Tab goes on from its element, as if it had
	 * never opened (the card holds nothing to stop at, or its last stop is passed). */
	function ontab(event: KeyboardEvent) {
		const owner = shown.owner;
		if (event.key !== 'Tab' || !owner) return;
		const stops = [
			...(event.currentTarget as HTMLElement).querySelectorAll<HTMLElement>(
				'a[href], button, input, [tabindex="0"]'
			)
		];
		const edge = event.shiftKey ? stops[0] : stops.at(-1);
		if (stops.length && document.activeElement !== edge) return;
		event.preventDefault();
		const card = event.currentTarget as HTMLElement;
		const page = [
			...document.querySelectorAll<HTMLElement>(
				'a[href], button:not(:disabled), input:not(:disabled), select, textarea, [tabindex="0"]'
			)
		].filter((el) => !card.contains(el) && el.getClientRects().length > 0);
		const next = event.shiftKey ? null : page[page.indexOf(owner) + 1];
		closeCard();
		// Once the popover has gone: its focus scope holds focus while it is there.
		tick().then(() => {
			refocus(owner);
			next?.focus();
		});
	}

	/** Bound to the pinned popover: closing it closes the card, focus back on its element. */
	const pinnedOpen = {
		get: () => !!shown.owner && shown.pinned,
		set: (open: boolean) => {
			if (open) return;
			const owner = shown.owner;
			closeCard();
			// After the popover has gone, so its focus scope doesn't take focus with it.
			if (owner) tick().then(() => refocus(owner));
		}
	};
	/** Bumped by a scroll that moves the card's element: the card follows it. */
	let moved = $state(0);

	/** A scroll that moves the card's element: the card follows while the element shows (focus
	 * scrolled it into view), and closes once it leaves the window. One elsewhere (a list turning
	 * on its own beside it) changes nothing. */
	function onscroll(event: Event) {
		const owner = shown.owner;
		if (!owner || shown.pinned) return;
		const target = event.target;
		if (target !== document && !(target instanceof Node && target.contains(owner))) return;
		const at = owner.getBoundingClientRect();
		if (at.bottom < 0 || at.top > innerHeight || at.right < 0 || at.left > innerWidth) closeCard();
		else moved++;
	}
</script>

<!--
	@component
	Draws the page's one hover card (`card()`, `cards()`). `HintLayer` mounts it: an app with a
	`HintLayer` in its root layout has nothing more to add.
-->
<svelte:window
	bind:innerWidth
	bind:innerHeight
	onkeydowncapture={onkeydown}
	onpointerdowncapture={onpointerdown}
	onscrollcapture={onscroll}
/>

{#if shown.owner && shown.content && !shown.pinned}
	<!-- In one frame, no fade or scale (D018). Screen readers hear the element's summary. -->
	<div
		bind:this={box}
		aria-hidden="true"
		data-slot="hover-card"
		class="fixed z-60 max-w-[calc(100vw-1rem)] rounded-lg border bg-popover p-3 text-body text-popover-foreground shadow-popover"
		style:left="{place.left}px"
		style:top="{place.top}px"
		onpointerenter={() => insideCard(true)}
		onpointerleave={() => insideCard(false)}
	>
		{@render shown.content(shown.arg)}
	</div>
{/if}

<Popover.Root bind:open={pinnedOpen.get, pinnedOpen.set}>
	{#if shown.owner && shown.content && shown.pinned}
		<Popover.Content
			customAnchor={shown.owner}
			side={shown.side ? 'right' : 'bottom'}
			align="start"
			sideOffset={GAP}
			class="w-auto p-3"
			data-slot="hover-card"
			onCloseAutoFocus={(e) => e.preventDefault()}
			onkeydowncapture={ontab}
		>
			{@render shown.content(shown.arg)}
		</Popover.Content>
	{/if}
</Popover.Root>
