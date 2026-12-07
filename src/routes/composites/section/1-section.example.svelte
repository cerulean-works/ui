<script lang="ts">
	import { Button, Section, StateMark } from '@cerulean-works/ui';

	const checkpoints = [
		{ step: 'step-12000', state: 'finished' },
		{ step: 'step-8000', state: 'finished' },
		{ step: 'step-4000', state: 'failed' }
	];
</script>

<Section title="Checkpoints" count={checkpoints.length}>
	{#snippet actions()}
		<Button variant="quiet" size="sm" icon="download">Export</Button>
	{/snippet}
	<ul class="divide-y divide-divider rounded-lg border">
		{#each checkpoints as c (c.step)}
			<li class="flex h-9 items-center justify-between px-3">
				<span class="font-mono text-small">{c.step}</span>
				<StateMark state={c.state} />
			</li>
		{/each}
	</ul>
</Section>
<Section title="Notes">
	<p class="text-muted-foreground">Learning rate halved after step 8000.</p>
</Section>
