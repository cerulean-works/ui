<script lang="ts">
	import { Spark, seriesColors } from '@cerulean-works/ui';

	const colors = seriesColors();
	const runs = ['run-0410', 'run-0411', 'run-0412'].map((name, r) => ({
		name,
		loss: Array.from({ length: 60 }, (_, i) => 0.5 + r * 0.2 + 2 * Math.exp(-i / (8 + r * 6)))
	}));
</script>

<div class="grid w-72 gap-1">
	{#each runs as run (run.name)}
		<div class="grid grid-cols-[5rem_1fr] items-center gap-3">
			<span class="text-small text-subtle">{run.name}</span>
			<Spark values={run.loss} color={colors.of(run.name)} label="{run.name} loss" class="h-6" />
		</div>
	{/each}
</div>
