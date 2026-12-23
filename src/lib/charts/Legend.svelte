<script lang="ts" module>
	import type { SeriesColors } from './series.js';

	export interface LegendProps {
		/** The series, in the order to list them. */
		keys: readonly string[];
		/** The chart's colours, so each key here matches its line. Unset, slots in `keys` order. */
		colors?: SeriesColors;
		/** Only these keys wear a colour; the rest are grey, as on the chart. */
		top?: readonly string[];
		/** The accessible name of the list. Default `Legend`. */
		label?: string;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { seriesColors } from './series.js';
	import { words } from '../words/index.js';

	let {
		keys,
		colors = seriesColors(),
		top,
		label = words().legend,
		class: className
	}: LegendProps = $props();
</script>

<!--
	@component
	The keys of a chart's series as short strokes in their colours. Worth it for two to five
	series; past that, label the lines or list the top few. Share one `seriesColors()` with the
	chart it keys.

	```svelte
	<Legend keys={['train', 'eval']} {colors} />
	<Legend keys={members} {colors} top={members.slice(0, 5)} />
	```
-->
<ul
	class={cn('flex flex-wrap gap-x-3.5 gap-y-1 text-small text-muted-foreground', className)}
	aria-label={label}
>
	{#each keys as key (key)}
		<li class="flex items-center gap-1.5">
			<span class="h-0.5 w-3 rounded-full" style:background={colors.of(key, top)}></span>
			{key}
		</li>
	{/each}
</ul>
