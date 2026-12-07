<script lang="ts">
	import { Legend, Spark, seriesColors } from '@cerulean-works/ui';

	const colors = seriesColors();
	const loss = {
		train: Array.from({ length: 60 }, (_, i) => 0.6 + 2 * Math.exp(-i / 12)),
		eval: Array.from({ length: 60 }, (_, i) => 0.95 + 1.8 * Math.exp(-i / 14))
	};
</script>

<div class="grid w-72 gap-2 rounded-lg border bg-card p-3">
	<Legend keys={Object.keys(loss)} {colors} />
	<!-- Overlaid sparks share one scale, so the gap between the lines is real. -->
	<div class="relative h-16">
		{#each Object.entries(loss) as [split, values] (split)}
			<Spark {values} min={0.5} max={2.8} color={colors.of(split)} class="absolute inset-0 h-16" />
		{/each}
	</div>
</div>
