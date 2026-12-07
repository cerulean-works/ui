<script lang="ts">
	import { Tabs } from '@cerulean-works/ui';

	let tab = $state('overview');
</script>

<Tabs.Root bind:value={tab}>
	<div class="border-b border-divider">
		<Tabs.List aria-label="Run">
			<Tabs.Trigger value="overview">Overview</Tabs.Trigger>
			<Tabs.Trigger value="metrics">Metrics</Tabs.Trigger>
			<Tabs.Trigger value="logs">Logs</Tabs.Trigger>
			<Tabs.Trigger value="config" disabled>Config</Tabs.Trigger>
		</Tabs.List>
	</div>
	<Tabs.Content value="overview" class="pt-3 text-subtle">
		12 checkpoints, best at step 4,800.
	</Tabs.Content>
	<Tabs.Content value="metrics" class="pt-3 text-subtle">
		Loss 1.82, eval accuracy 61.4%.
	</Tabs.Content>
	<Tabs.Content value="logs" class="pt-3 font-mono text-small text-subtle">
		[14:02:11] step 4800 loss=1.82
	</Tabs.Content>
</Tabs.Root>
