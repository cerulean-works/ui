<script lang="ts">
	import * as Select from './index.js';

	const partitions = [
		{ value: 'gp1d', label: 'gp1d (1 day)' },
		{ value: 'gp4d', label: 'gp4d (4 days)' }
	];

	let partition = $state('');
</script>

<Select.Root type="single" bind:value={partition} items={partitions}>
	<Select.Trigger placeholder="Partition" aria-label="Partition" />
	<Select.Content>
		{#each partitions as p (p.value)}
			<Select.Item value={p.value} label={p.label} />
		{/each}
	</Select.Content>
</Select.Root>
<output>value={partition}</output>
