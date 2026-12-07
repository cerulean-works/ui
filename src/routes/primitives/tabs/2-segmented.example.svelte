<script lang="ts">
	import { Tabs } from '@cerulean-works/ui';

	let view = $state('table');
</script>

<Tabs.Root bind:value={view}>
	<Tabs.List variant="segmented" aria-label="View">
		<Tabs.Trigger value="table" icon="table">Table</Tabs.Trigger>
		<Tabs.Trigger value="chart" icon="chart-line">Chart</Tabs.Trigger>
	</Tabs.List>
</Tabs.Root>
