<script lang="ts">
	import { Sheet } from '@cerulean-works/ui';

	const sides = ['top', 'right', 'bottom', 'left'] as const;
</script>

<div class="flex flex-wrap gap-2">
	{#each sides as side (side)}
		<Sheet.Root>
			<Sheet.Trigger class="capitalize">{side}</Sheet.Trigger>
			<Sheet.Content {side}>
				<Sheet.Header>
					<Sheet.Title>Node gpu-a17</Sheet.Title>
					<Sheet.Description>8 × H100, idle for 12 minutes</Sheet.Description>
				</Sheet.Header>
			</Sheet.Content>
		</Sheet.Root>
	{/each}
</div>
