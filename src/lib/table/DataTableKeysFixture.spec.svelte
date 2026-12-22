<script lang="ts">
	import * as DropdownMenu from '../dropdown-menu/index.js';
	import { listKeys } from '../keys/dom.js';
	import type { Keymap } from '../keys/keymap.svelte.js';
	import DataTable from './DataTable.svelte';

	let { keymap }: { keymap: Keymap } = $props();
	const runs = [
		{ id: 'r1', name: 'sweep-17' },
		{ id: 'r2', name: 'sweep-18' }
	];
</script>

<div {@attach listKeys({ keymap })}>
	<DataTable
		class="w-[600px]"
		rows={runs}
		key={(r) => r.id}
		rowLabel={(r) => r.name}
		columns={[{ id: 'name', label: 'Name', value: (r) => r.name }]}
		label="Runs"
	>
		{#snippet menu(run)}
			<DropdownMenu.Item>Archive {run.name}</DropdownMenu.Item>
		{/snippet}
	</DataTable>
</div>
