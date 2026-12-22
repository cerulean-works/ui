<script lang="ts">
	import { listKeys } from '@cerulean-works/ui';

	const runs = [
		{ id: 'r1', name: 'lr-sweep-1', state: 'Finished', project: 'pretrain-350m' },
		{ id: 'r2', name: 'lr-sweep-2', state: 'Running', project: 'pretrain-350m' },
		{ id: 'r3', name: 'bank-eval-v2', state: 'Failed', project: 'evals' },
		{ id: 'r4', name: 'mix-w0.8', state: 'Finished', project: 'data-mix' }
	];
</script>

<div class="grid max-w-96 gap-2">
	<ul class="grid gap-px" {@attach listKeys()}>
		{#each runs as run (run.id)}
			<li
				id={run.id}
				data-keyrow
				class="flex h-8 items-center gap-3 rounded-md px-2 text-body hover:bg-muted data-cursor:bg-muted"
			>
				<a href="#{run.id}" class="flex-1 truncate">{run.name}</a>
				<span class="text-small text-muted-foreground">{run.project}</span>
				<span class="w-16 text-small text-subtle">{run.state}</span>
			</li>
		{/each}
	</ul>
	<p class="text-small text-muted-foreground">
		↑ and ↓ move the cursor (J and K too), → or Enter opens, Esc lets go.
	</p>
</div>
