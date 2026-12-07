<script lang="ts">
	import { StatTile } from '@cerulean-works/ui';

	// Stands in for a Spark, which the charts package draws.
	const points = [12, 18, 15, 22, 30, 26, 34, 41, 38, 46, 44, 52];
	const max = Math.max(...points);
	const path = points
		.map((p, i) => `${(i / (points.length - 1)) * 100},${40 - (p / max) * 36}`)
		.join(' ');
</script>

<div class="grid max-w-xs">
	<StatTile title="Pages crawled per minute" value={52} unit="pages/min" delta="+18%">
		{#snippet chart()}
			<svg viewBox="0 0 100 40" preserveAspectRatio="none" class="size-full" aria-hidden="true">
				<polyline
					points={path}
					fill="none"
					stroke="var(--series-1)"
					stroke-width="1.5"
					vector-effect="non-scaling-stroke"
				/>
			</svg>
		{/snippet}
	</StatTile>
</div>
