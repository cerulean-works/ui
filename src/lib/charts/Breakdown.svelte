<script lang="ts" module>
	import type { Part } from './breakdown.js';
	import type { SeriesColors } from './series.js';

	export interface BreakdownProps {
		/** What is broken down, over the bar: `Cost this month`. */
		title: string;
		/** The parts; at most five rows, the smallest folded into Other. */
		parts: readonly Part[];
		/**
		 * The whole (a quota, a budget), on the Total row; default the parts' sum. Past their sum
		 * the bar's track shows and a `rest` row holds the difference, so the rows add up.
		 */
		total?: number;
		/** The row for what the parts leave of `total`: `Free`, `Left`. Default `Left`. */
		rest?: string;
		/** Said after the total: `GPU h`. Money says its own in `format`. */
		unit?: string;
		/** Writes a value: `money`, `bytes`, `duration`. Default `num`. */
		format?: (n: number) => string;
		/** One muted line under the total: where the figures come from, what is left out. */
		footnote?: string;
		/** The chart's colours, so each part matches its series elsewhere. */
		colors?: SeriesColors;
		class?: string;
	}
</script>

<script lang="ts">
	import { num } from '../format/format.js';
	import { cn } from '../utils/index.js';
	import { partsSum, sharePercents, shownParts } from './breakdown.js';
	import { seriesColors } from './series.js';
	import StackBar from './StackBar.svelte';

	let {
		title,
		parts,
		total,
		rest = 'Left',
		unit,
		format = num,
		footnote,
		colors = seriesColors(),
		class: className
	}: BreakdownProps = $props();

	const shown = $derived(
		shownParts(parts, colors, {
			total: total === undefined ? undefined : Math.max(total, partsSum(parts))
		})
	);
	const sum = $derived(shown.reduce((all, p) => all + p.value, 0));
	const whole = $derived(Math.max(total ?? sum, sum));
	// A rounding crumb between the parts and a total that is their sum is no part.
	const left = $derived(whole - sum > whole * 1e-9 ? whole - sum : 0);
	// Rounded together, the rest row's with them: the shares read as they add up.
	const percents = $derived(
		sharePercents([...shown.map((p) => p.share), ...(left > 0 ? [left / whole] : [])])
	);
</script>

<!--
	@component
	What a figure is made of: a title, a thin stacked bar, a row per part (largest first, its
	value and share) and the total under a rule. Made for a hover card on the figure; nothing in
	it moves.

	```svelte
	{#snippet cost()}
		<Breakdown title="Cost this month" parts={costs} total={412} format={money} />
	{/snippet}
	<span {@attach card(cost, { summary: 'Cost $412: GPU $312, storage $88, egress $12' })}>
		{money(412)}
	</span>
	```
-->
<div class={cn('grid w-64 gap-2.5 text-small', className)}>
	<div class="grid gap-2">
		<p class="font-medium text-foreground">{title}</p>
		<StackBar {parts} total={whole} {colors} />
	</div>
	<table class="w-full border-collapse tabular-nums">
		<tbody>
			{#each shown as part, i (i)}
				<tr class="h-6">
					<td class="w-3 pr-2">
						<span class="block size-2 rounded-xs" style:background={part.color}></span>
					</td>
					<td class={cn('max-w-0 truncate pr-3', part.other && 'text-muted-foreground')}>
						{part.label}
					</td>
					<td class="pr-2 text-right whitespace-nowrap">{format(part.value)}</td>
					<td class="w-9 text-right text-muted-foreground">{percents[i]}</td>
				</tr>
			{/each}
			{#if left > 0}
				<tr class="h-6 text-muted-foreground">
					<td class="w-3 pr-2">
						<span class="block size-2 rounded-xs border border-faint"></span>
					</td>
					<td class="max-w-0 truncate pr-3">{rest}</td>
					<td class="pr-2 text-right whitespace-nowrap">{format(left)}</td>
					<td class="w-9 text-right">{percents[shown.length]}</td>
				</tr>
			{/if}
		</tbody>
		<tfoot>
			<tr class="h-7 border-t border-divider font-medium">
				<td></td>
				<td class="pr-3">Total</td>
				<td class="pr-2 text-right whitespace-nowrap">{format(whole)}</td>
				<!-- The unit where the shares are, so the total lines up with the amounts above. -->
				<td class="text-right font-normal text-muted-foreground">{unit ?? ''}</td>
			</tr>
		</tfoot>
	</table>
	{#if footnote}<p class="text-muted-foreground">{footnote}</p>{/if}
</div>
