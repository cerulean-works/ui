<script lang="ts">
	import { Label, Switch } from '@cerulean-works/ui';

	const settings = $state([
		{ id: 'fail', label: 'Email me when a run fails', on: true },
		{ id: 'budget', label: 'Warn at 80% of the monthly budget', on: true },
		{ id: 'digest', label: 'Weekly digest', on: false }
	]);
</script>

<div class="grid max-w-md divide-y divide-divider rounded-lg border">
	{#each settings as s (s.id)}
		<Label class="h-11 justify-between gap-4 px-3">
			{s.label}
			<Switch bind:checked={s.on} />
		</Label>
	{/each}
</div>
