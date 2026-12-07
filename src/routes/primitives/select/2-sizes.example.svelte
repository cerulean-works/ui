<script lang="ts">
	import { Select } from '@cerulean-works/ui';

	const ranges = [
		{ value: '24h', label: 'Last 24 hours' },
		{ value: '7d', label: 'Last 7 days' },
		{ value: '30d', label: 'Last 30 days' }
	];

	let range = $state('7d');
</script>

<div class="flex flex-wrap items-center gap-2">
	{#each ['md', 'sm'] as const as size (size)}
		<Select.Root type="single" bind:value={range} items={ranges}>
			<Select.Trigger {size} class="w-40" />
			<Select.Content>
				{#each ranges as r (r.value)}
					<Select.Item value={r.value} label={r.label} />
				{/each}
			</Select.Content>
		</Select.Root>
	{/each}
</div>
