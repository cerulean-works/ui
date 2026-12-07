<script lang="ts">
	import { Button, HeightBox } from '@cerulean-works/ui';

	let rows = $state(['run-0412', 'run-0413']);
	let next = 414;
</script>

<div class="grid w-72 gap-2">
	<div class="flex gap-2">
		<Button onclick={() => (rows = [...rows, `run-0${next++}`])}>Add a row</Button>
		<Button variant="outline" onclick={() => (rows = rows.slice(0, -1))}>Remove one</Button>
	</div>
	<HeightBox class="rounded-lg border bg-card">
		{#each rows as row (row)}
			<div class="flex h-8 items-center border-b border-divider px-3 last:border-0">{row}</div>
		{/each}
	</HeightBox>
	<p class="text-small text-subtle">What is below moves with the box, never jumps.</p>
</div>
