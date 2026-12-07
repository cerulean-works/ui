<script lang="ts">
	import { Button, EmptyState, Page, Tabs } from '@cerulean-works/ui';

	let view = $state('active');
</script>

<div class="flex h-72 flex-col overflow-hidden rounded-lg border">
	<Page title="Runs" width="full">
		{#snippet actions()}
			<Button variant="primary" size="bar" icon="plus">New run</Button>
		{/snippet}
		{#snippet toolbar()}
			<Tabs.Root bind:value={view}>
				<Tabs.List aria-label="View" class="ml-2">
					<Tabs.Trigger value="active">Active</Tabs.Trigger>
					<Tabs.Trigger value="finished">Finished</Tabs.Trigger>
				</Tabs.List>
			</Tabs.Root>
		{/snippet}
		<EmptyState icon="flask-conical" title="No active runs" />
	</Page>
</div>
