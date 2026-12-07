<script lang="ts">
	import { Button, Select } from '@cerulean-works/ui';

	const groups = [
		{ value: 'none', label: 'No grouping' },
		{ value: 'project', label: 'Project' },
		{ value: 'user', label: 'User' }
	];

	let group = $state('project');
</script>

<div class="flex h-9 items-center gap-1 border-b border-divider">
	<Button variant="quiet" size="bar" icon="list-filter">Filter</Button>
	<Select.Root type="single" bind:value={group} items={groups}>
		<Select.Trigger variant="quiet" size="bar" aria-label="Group by" />
		<Select.Content>
			{#each groups as g (g.value)}
				<Select.Item value={g.value} label={g.label} />
			{/each}
		</Select.Content>
	</Select.Root>
</div>
