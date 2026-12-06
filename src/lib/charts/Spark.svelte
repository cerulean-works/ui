<script lang="ts" module>
	export interface SparkProps {
		/** The values, oldest first. `null` is a gap; the line breaks there. */
		values: readonly (number | null | undefined)[];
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
		/** Size it here; default `h-8 w-full`. */
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { sparkGeometry } from './spark.js';

	let {
		values,
		min,
		max,
		label,
		color = 'var(--link)',
		dot = true,
		class: className
	}: SparkProps = $props();

	const id = $props.id();
	const geometry = $derived(sparkGeometry(values, { min, max }));
</script>

<!--
	@component
	A trend with no axes: one line over a wash that fades downward, the newest value marked. The
	shape is what is read; the number beside it says how much.

	```svelte
	<Spark values={losses} label="Loss, last 24 hours" />
	<Spark values={gpusInUse} min={0} max={256} color="var(--series-3)" class="h-11" />
	```
-->
<div
	class={cn('relative h-8 w-full', className)}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : true}
>
	<svg
		class="absolute inset-0 size-full overflow-visible"
		viewBox="0 0 100 100"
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
		<path d={geometry.area} fill="url(#{id}-wash)" />
		<path
			d={geometry.line}
			fill="none"
			style:stroke={color}
			stroke-width="1.5"
			stroke-linejoin="round"
			stroke-linecap="round"
			vector-effect="non-scaling-stroke"
		/>
	</svg>
	{#if dot && geometry.end}
		<span
			class="absolute size-1.5 -translate-1/2 rounded-full"
			style:left="{geometry.end[0]}%"
			style:top="{geometry.end[1]}%"
			style:background={color}
		></span>
	{/if}
</div>
