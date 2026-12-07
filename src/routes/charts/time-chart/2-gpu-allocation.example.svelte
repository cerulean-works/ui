<script lang="ts">
	import { TimeChart } from '@cerulean-works/ui';
	import { slurmUtilization } from '../../../gallery/data.js';
</script>

<!-- A point a minute for two hours, per GPU class. -->
<TimeChart
	label="GPUs allocated per class, last two hours"
	series={slurmUtilization}
	y={{ min: 0, unit: 'GPUs' }}
	class="h-48"
/>
