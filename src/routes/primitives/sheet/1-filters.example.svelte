<script lang="ts">
	import { Checkbox, Label, Sheet } from '@cerulean-works/ui';

	const states = $state([
		{ name: 'Running', on: true },
		{ name: 'Finished', on: true },
		{ name: 'Failed', on: false }
	]);
</script>

<Sheet.Root>
	<Sheet.Trigger variant="quiet" size="bar" icon="sliders-horizontal">Filters</Sheet.Trigger>
	<Sheet.Content>
		<Sheet.Header>
			<Sheet.Title>Filters</Sheet.Title>
		</Sheet.Header>
		<div class="grid gap-2.5">
			{#each states as s (s.name)}
				<Label><Checkbox bind:checked={s.on} /> {s.name}</Label>
			{/each}
		</div>
		<Sheet.Footer>
			<Sheet.Close variant="primary">Done</Sheet.Close>
		</Sheet.Footer>
	</Sheet.Content>
</Sheet.Root>
