<script lang="ts">
	import { Button, DataTable, listKeys, type DataTableSort } from '@cerulean-works/ui';

	const nodes = [
		{ name: 'gn1104', partition: 'gp1d', free: 0, load: 0.97 },
		{ name: 'gn1012', partition: 'gp1d', free: 3, load: 0.61 },
		{ name: 'gn0807', partition: 'gtest', free: 8, load: 0.02 },
		{ name: 'gn1203', partition: 'gp4d', free: 1, load: 0.88 },
		{ name: 'gn0915', partition: 'gp2d', free: null, load: null }
	];

	let sort = $state<DataTableSort | null>({ id: 'free', desc: true });
	let selected = $state<string[]>([]);
	let table = $state<HTMLElement | null>(null);

	/** Clear goes as the selection does: focus moves to Select all, never to the page. */
	function clear() {
		selected = [];
		table?.querySelector<HTMLElement>('[aria-label="Select all rows"]')?.focus();
	}
</script>

<div class="grid gap-2">
	<div class="flex h-7 items-center gap-2 text-small text-muted-foreground">
		{#if selected.length}
			<span class="text-foreground">{selected.length} selected</span>
			<Button size="xs" variant="quiet" onclick={clear}>Clear</Button>
		{:else}
			{nodes.length} nodes
		{/if}
	</div>
	<!-- The list's keys: ↑ ↓ move the cursor, X ticks its row, ⇧ with the arrows ticks a run. -->
	<div bind:this={table} {@attach listKeys()}>
		<DataTable
			label="Nodes"
			rows={nodes}
			key={(n) => n.name}
			columns={[
				{ id: 'name', label: 'Node', value: (n) => n.name },
				{ id: 'partition', label: 'Partition', value: (n) => n.partition },
				{ id: 'free', label: 'Free GPUs', value: (n) => n.free, align: 'end' },
				{
					id: 'load',
					label: 'Load',
					value: (n) => n.load,
					format: (n) => (n.load === null ? 'Down' : `${Math.round(n.load * 100)}%`),
					align: 'end'
				}
			]}
			bind:sort
			bind:selected
		/>
	</div>
</div>
