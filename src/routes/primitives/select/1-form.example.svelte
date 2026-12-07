<script lang="ts">
	import { Label, Select } from '@cerulean-works/ui';

	const partitions = [
		{ value: 'gp1d', label: 'gp1d (H100, 1 day)' },
		{ value: 'gp4d', label: 'gp4d (H100, 4 days)' },
		{ value: 'gtest', label: 'gtest (30 minutes)' }
	];

	let partition = $state('');
</script>

<div class="grid max-w-xs gap-1.5">
	<Label for="select-partition">Partition</Label>
	<Select.Root type="single" bind:value={partition} items={partitions}>
		<Select.Trigger id="select-partition" placeholder="Choose a partition" class="w-full" />
		<Select.Content>
			{#each partitions as p (p.value)}
				<Select.Item value={p.value} label={p.label} />
			{/each}
		</Select.Content>
	</Select.Root>
</div>
