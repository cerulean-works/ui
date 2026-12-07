<script lang="ts">
	import { Select } from '@cerulean-works/ui';

	const models = {
		Llama: ['llama-3-8b', 'llama-3-70b'],
		Qwen: ['qwen2.5-7b', 'qwen2.5-32b']
	};

	let model = $state('qwen2.5-7b');
</script>

<Select.Root type="single" bind:value={model}>
	<Select.Trigger class="w-48" />
	<Select.Content>
		{#each Object.entries(models) as [family, names], i (family)}
			{#if i > 0}<Select.Separator />{/if}
			<Select.Group>
				<Select.GroupHeading>{family}</Select.GroupHeading>
				{#each names as name (name)}
					<Select.Item value={name} label={name} />
				{/each}
			</Select.Group>
		{/each}
	</Select.Content>
</Select.Root>
