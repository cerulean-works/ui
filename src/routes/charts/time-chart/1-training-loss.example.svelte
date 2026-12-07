<script lang="ts">
	import { Button, Legend, TimeChart, seriesColors, type TimeChartRange } from '@cerulean-works/ui';
	import { lossCurves } from '../../../gallery/data.js';

	// 8 runs of 40,000 steps: 320,000 points.
	const runs = ['mix-w0.8', 'mix-w0.6', 'mix-w0.4', 'base', 'lr-3e-4', 'lr-1e-4', 'warm-2k', 'ema'];
	const series = lossCurves(runs, 40_000);
	const colors = seriesColors();
	let range = $state<TimeChartRange | null>(null);
</script>

<div class="grid gap-3">
	<div class="flex h-7 items-center justify-between gap-3">
		<Legend keys={runs} {colors} />
		{#if range}
			<Button variant="ghost" size="sm" onclick={() => (range = null)}>Show all steps</Button>
		{/if}
	</div>
	<TimeChart label="Training loss" x="step" {series} {colors} bind:range />
</div>
