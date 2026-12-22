<script lang="ts" module>
	import type { Part } from './breakdown.js';
	import type { SeriesColors } from './series.js';

	export interface StackBarProps {
		/** The parts, drawn largest first from the left. */
		parts: readonly Part[];
		/** The whole the parts are out of; past their sum the track shows. Default their sum. */
		total?: number;
		/** Segments past this many fold into one grey Other (default 5). */
		max?: number;
		/** The chart's colours, so each part matches it elsewhere. Unset, slots by size. */
		colors?: SeriesColors;
		/** The accessible name. Unset, the bar is decoration beside rows that say it. */
		label?: string;
		class?: string;
	}
</script>

<script lang="ts">
	import { percent } from '../format/format.js';
	import { cn } from '../utils/index.js';
	import { shownParts } from './breakdown.js';
	import { seriesColors } from './series.js';

	let {
		parts,
		total,
		max = 5,
		colors = seriesColors(),
		label,
		class: className
	}: StackBarProps = $props();

	const shown = $derived(shownParts(parts, colors, { total, max }));
	const described = $derived(shown.map((p) => `${p.label} ${percent(p.share)}`).join(', '));
</script>

<!--
	@component
	A whole split into its parts, as one thin bar of coloured segments (GitHub's language bar).
	Still: a new reading redraws it, it doesn't ease. `Breakdown` puts one over its rows.

	```svelte
	<StackBar parts={[{ label: 'GPU', value: 312 }, { label: 'Storage', value: 88 }]} />
	<StackBar parts={byUser} total={quota} label="Quota by user" class="h-2" />
	```
-->
<div
	class={cn('flex h-1 w-full gap-px overflow-hidden rounded-full bg-border', className)}
	role={label ? 'img' : undefined}
	aria-label={label ? `${label}: ${described}` : undefined}
	aria-hidden={label ? undefined : true}
>
	{#each shown as part (part.label)}
		<div
			class="h-full min-w-px"
			style:flex="0 0 calc({part.share * 100}% - 1px)"
			style:background={part.color}
		></div>
	{/each}
</div>
