<script lang="ts">
	import { Checkbox, Label } from '@cerulean-works/ui';

	let runs = $state([
		{ name: 'sweep-17-lr1e-4', on: true },
		{ name: 'sweep-17-lr3e-4', on: false },
		{ name: 'sweep-17-lr1e-3', on: true }
	]);

	const count = $derived(runs.filter((r) => r.on).length);
</script>

<div class="grid gap-2">
	<Label>
		<Checkbox
			checked={count === runs.length}
			indeterminate={count > 0 && count < runs.length}
			onCheckedChange={(on) => runs.forEach((r) => (r.on = on))}
		/>
		{count} of {runs.length} runs selected
	</Label>
	<div class="grid gap-2 pl-6">
		{#each runs as run (run.name)}
			<Label><Checkbox bind:checked={run.on} /> {run.name}</Label>
		{/each}
	</div>
</div>
