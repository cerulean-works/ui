<script lang="ts">
	import DataTable, { type DataTableColumn } from './DataTable.svelte';
	import type { DataTableSort } from './sort.js';

	interface Run {
		id: string;
		name: string;
		project: string;
		gpus: number | null;
	}

	const runs: Run[] = [
		{ id: 'r1', name: 'sft-run-2', project: 'llama', gpus: 8 },
		{ id: 'r2', name: 'sft-run-10', project: 'qwen', gpus: 64 },
		{ id: 'r3', name: 'dpo-run-1', project: 'llama', gpus: null },
		{ id: 'r4', name: 'eval-run-3', project: 'olmo', gpus: 1 }
	];

	const columns: DataTableColumn<Run>[] = [
		{ id: 'name', label: 'Name', value: (r) => r.name, hideable: false },
		{ id: 'project', label: 'Project', value: (r) => r.project, sortable: false },
		{ id: 'gpus', label: 'GPUs', value: (r) => r.gpus, align: 'end', minWidth: 48 }
	];

	let sort = $state<DataTableSort | null>(null);
	let selected = $state<string[]>([]);
	let widths = $state<Record<string, number>>({});
	let hidden = $state<string[]>([]);
	let opened = $state<string | null>(null);

	/** `clickable: false` leaves rows unopenable (a selection-only table); `inPanel` puts the
	 * table in a focusable panel, as a tab panel is. */
	let { clickable = true, inPanel = false }: { clickable?: boolean; inPanel?: boolean } = $props();
</script>

<button type="button">Before</button>
<!-- A stand-in for a bits-ui tab panel, which is focusable. -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<div tabindex={inPanel ? 0 : undefined} role={inPanel ? 'tabpanel' : undefined}>
	<DataTable
		class="w-[600px]"
		rows={runs}
		key={(r) => r.id}
		rowLabel={(r) => r.name}
		{columns}
		label="Runs"
		bind:sort
		bind:selected
		bind:widths
		bind:hidden
		onrowclick={clickable ? (r) => (opened = r.id) : undefined}
	/>
</div>
<output data-testid="state">
	{JSON.stringify({ opened, sort, selected: [...selected].sort(), widths, hidden })}
</output>
