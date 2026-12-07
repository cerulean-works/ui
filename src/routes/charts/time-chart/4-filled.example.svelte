<script lang="ts">
	import { TimeChart, seriesColors } from '@cerulean-works/ui';
	import { slurmUtilization } from '../../../gallery/data.ts';

	// One cluster's allocation as a share of its GPUs, washed underneath like a Spark.
	const one = slurmUtilization.slice(0, 1);
	const link = { ...seriesColors(), of: () => 'var(--link)' };
</script>

<TimeChart
	label="GPUs allocated on one class, last two hours"
	series={one}
	y={{ min: 0, unit: 'GPUs' }}
	colors={link}
	fill
	class="h-28"
/>
