<script lang="ts">
	import { StateMark } from '@cerulean-works/ui';

	const nodes = [
		{ name: 'gn1101', state: 'ALLOCATED' },
		{ name: 'gn1102', state: 'MIXED' },
		{ name: 'gn1103', state: 'DRAINED' },
		{ name: 'gn1104', state: 'DOWN' },
		{ name: 'gn1105', state: 'IDLE' }
	];
</script>

<div class="grid gap-3">
	<ul class="flex flex-wrap gap-3">
		{#each nodes as node (node.name)}
			<li class="flex items-center gap-1 font-mono text-small">
				<StateMark state={node.state} dot />{node.name}
			</li>
		{/each}
	</ul>
	<div class="flex gap-5">
		<StateMark state="running" label="3 provisioning" />
		<StateMark state="failed" label="2 failing" />
	</div>
</div>
