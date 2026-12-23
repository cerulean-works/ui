<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface SparkProps {
		/** The values, oldest first. `null` is a gap; the line breaks there. */
		values: readonly (number | null | undefined)[];
		/** Where each value sits along x (its step, its time); unset, evenly spaced. */
		x?: readonly number[];
		/** The value at the bottom edge (`0` for counts); unset, the least value. */
		min?: number;
		/** The value at the top edge (a meter's whole); unset, the greatest value. */
		max?: number;
		/** The accessible name. Unset, the spark is decoration beside its number. */
		label?: string;
		/** Any CSS colour; default `var(--link)`. A series' colour comes from `seriesColors`. */
		color?: string;
		/** Mark the newest value with a dot. Default `true`. */
		dot?: boolean;
		/**
		 * `in`: the line draws itself in when it first shows, then its wash, dot and `end` fade in.
		 * `new`: each time values are added, the new stretch draws in at the end. Unset, no motion.
		 */
		draw?: 'in' | 'new';
		/** Something is running right now: the dot breathes. */
		live?: boolean;
		/** A reading by the dot (the latest value), above it or under it where there is room. */
		end?: Snippet;
		/** Said in the line's place when no value is in range (default `No data in this range`). */
		empty?: string;
		/** Size it here; default `h-8 w-full`. */
		class?: string;
	}
</script>

<script lang="ts">
	import { drawIn } from '../motion/motion.js';
	import { cn } from '../utils/index.js';
	import { sparkGeometry } from './spark.js';
	import { words } from '../words/index.js';

	let {
		values,
		x,
		min,
		max,
		label,
		color = 'var(--link)',
		dot = true,
		draw,
		live = false,
		end,
		empty = words().noData,
		class: className
	}: SparkProps = $props();

	/** No value to draw: one muted line says so, with no wash, dot or reading. */
	const blank = $derived(!values.some((v) => v != null && Number.isFinite(v)));

	const id = $props.id();
	/** The box in px, once measured: the line is drawn in it so a draw-in's dashes are true. */
	let width = $state(0);
	let height = $state(0);
	const measured = $derived(width > 0 && height > 0);

	/** How many values were drawn last time, and how many the newest stretch holds. */
	let seen = 0;
	let fresh = $state(0);
	$effect.pre(() => {
		const n = values.length;
		if (draw === 'new' && seen && n > seen) fresh = n - seen;
		seen = n;
	});

	const geometry = $derived(
		sparkGeometry(values, {
			min,
			max,
			x,
			width: measured ? width : 100,
			height: measured ? height : 100,
			from: fresh ? values.length - fresh : undefined
		})
	);
	/** The newest point as a share of the box, for the dot and the reading. */
	const endAt = $derived(
		geometry.end && [
			geometry.end[0] / (measured ? width : 100),
			geometry.end[1] / (measured ? height : 100)
		]
	);

	/** `in`: hidden until measured, then drawn once. */
	// svelte-ignore state_referenced_locally
	let drawn = $state(draw !== 'in');
	function drawOnce(path: SVGPathElement) {
		if (drawn || !measured || !geometry.line) return;
		drawn = true;
		drawIn(path, { delay: 180 });
	}

	/** The reading's height, to put it above the dot only when it fits there. */
	let endHeight = $state(0);
	const endAbove = $derived(endAt != null && endAt[1] * height - 8 >= endHeight);
	const after = $derived(draw === 'in' ? 'animate-after-draw' : undefined);
</script>

<!--
	@component
	A trend with no axes: one line over a wash that fades downward, the newest value marked. The
	shape is what is read; the number beside it says how much.

	```svelte
	<Spark values={losses} label="Loss, last 24 hours" />
	<Spark values={gpusInUse} min={0} max={256} color="var(--series-3)" class="h-11" />
	<Spark values={loss} x={steps} draw="new" live>
		{#snippet end()}<span class="text-large">{loss.at(-1)}</span>{/snippet}
	</Spark>
	```
-->
<div
	class={cn('relative h-8 w-full', className)}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : true}
	bind:clientWidth={width}
	bind:clientHeight={height}
>
	{#if blank}
		<span class="absolute inset-0 flex items-center text-small text-faint">{empty}</span>
	{:else}
		<!-- In its box's own pixels once measured; before that, a stretched 100 by 100 box. -->
		<svg
			class="absolute inset-0 size-full overflow-visible"
			viewBox={measured ? `0 0 ${width} ${height}` : '0 0 100 100'}
			preserveAspectRatio="none"
			aria-hidden="true"
		>
			<defs>
				<!-- Fades out downward, so dark mode gets no slab under the line. -->
				<linearGradient id="{id}-wash" x1="0" y1="0" x2="0" y2="1">
					<stop offset="0" style:stop-color={color} stop-opacity="0.16" />
					<stop offset="1" style:stop-color={color} stop-opacity="0" />
				</linearGradient>
			</defs>
			<path d={geometry.area} fill="url(#{id}-wash)" class={after} />
			<path
				d={geometry.line}
				fill="none"
				style:stroke={color}
				style:opacity={drawn ? undefined : 0}
				stroke-width="1.5"
				stroke-linejoin="round"
				stroke-linecap="round"
				vector-effect={measured ? undefined : 'non-scaling-stroke'}
				{@attach draw === 'in' ? drawOnce : undefined}
			/>
			{#if geometry.tail}
				{#key geometry.tail}
					<path
						d={geometry.tail}
						fill="none"
						style:stroke={color}
						stroke-width="1.5"
						stroke-linejoin="round"
						stroke-linecap="round"
						{@attach (path: SVGPathElement) => void drawIn(path)}
					/>
				{/key}
			{/if}
		</svg>
		{#if dot && endAt}
			<span
				class={['absolute', after]}
				style:left="{endAt[0] * 100}%"
				style:top="{endAt[1] * 100}%"
			>
				{#if live}
					<span
						class="absolute size-3 -translate-1/2 animate-breathe rounded-full"
						style:background="color-mix(in oklab, {color} 25%, transparent)"
					></span>
				{/if}
				<span class="absolute size-1.5 -translate-1/2 rounded-full" style:background={color}></span>
			</span>
		{/if}
		{#if end && endAt}
			<span
				class={['halo pointer-events-none absolute right-0 text-right leading-tight', after]}
				style:bottom={endAbove ? `calc(${(1 - endAt[1]) * 100}% + 8px)` : undefined}
				style:top={endAbove ? undefined : `calc(${endAt[1] * 100}% + 8px)`}
				bind:offsetHeight={endHeight}
			>
				{@render end()}
			</span>
		{/if}
	{/if}
</div>

<style>
	/* The reading over a curve that runs through it: outlined in the card's colour, so the line
		breaks around the text instead of striking it. */
	.halo :global(*) {
		-webkit-text-stroke: 4px var(--card);
		paint-order: stroke fill;
	}
</style>
