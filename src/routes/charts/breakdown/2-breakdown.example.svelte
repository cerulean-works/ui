<script lang="ts">
	import { Breakdown, bytes } from '@cerulean-works/ui';

	const storage = [
		{ label: 'Checkpoints', value: 4.2e12 },
		{ label: 'Datasets', value: 1.9e12 },
		{ label: 'Logs', value: 2.1e11 }
	];
</script>

<div class="w-fit rounded-lg border bg-popover p-3 shadow-popover">
	<Breakdown
		title="Storage"
		parts={storage}
		total={8e12}
		rest="Free"
		format={bytes}
		footnote="The team's quota, counted hourly"
	/>
</div>
