<script lang="ts">
	import { Button, reorder } from '@cerulean-works/ui';

	let runs = $state([
		{ id: 'run-0412', loss: 0.81 },
		{ id: 'run-0413', loss: 0.92 },
		{ id: 'run-0414', loss: 1.04 },
		{ id: 'run-0415', loss: 1.2 }
	]);

	function step() {
		runs = runs
			.map((r) => ({ ...r, loss: +(r.loss * (0.8 + Math.random() * 0.3)).toFixed(2) }))
			.sort((a, b) => a.loss - b.loss);
	}
</script>

<div class="grid w-72 gap-2">
	<Button onclick={step}>Next step</Button>
	<ol class="grid rounded-lg border bg-card">
		{#each runs as run (run.id)}
			<li class="flex h-8 items-center justify-between px-3" animate:reorder>
				<span>{run.id}</span><span class="text-subtle tabular-nums">{run.loss}</span>
			</li>
		{/each}
	</ol>
</div>
