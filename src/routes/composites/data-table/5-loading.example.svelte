<script lang="ts">
	import { Button, DataTable, bytes, persisted, type DataTableSort } from '@cerulean-works/ui';

	interface Dataset {
		name: string;
		size: number;
	}

	const all: Dataset[] = [
		{ name: 'tulu-3-sft', size: 4.1e9 },
		{ name: 'ultrafeedback', size: 2.3e9 },
		{ name: 'mmlu-pro', size: 1.2e8 }
	];
	let rows = $state<Dataset[]>(all);
	let loading = $state<number | undefined>();
	// Sort, widths and hidden columns kept in this browser between visits.
	const sort = persisted<DataTableSort | null>('gallery:datasets:sort', null);
	const widths = persisted<Record<string, number>>('gallery:datasets:widths', {});
	const hidden = persisted<string[]>('gallery:datasets:hidden', []);

	/** A refresh keeps the rows on screen; a first load (no rows yet) shows placeholders past 400 ms. */
	function load(ms: number, first = false) {
		if (first) rows = [];
		loading = 3;
		setTimeout(() => {
			rows = all;
			loading = undefined;
		}, ms);
	}
</script>

<div class="grid gap-3">
	<div class="flex gap-2">
		<Button size="sm" onclick={() => load(2000)}>Refresh, 2 s</Button>
		<Button size="sm" onclick={() => load(2000, true)}>First load, 2 s</Button>
	</div>
	<DataTable
		label="Datasets"
		{rows}
		{loading}
		key={(d) => d.name}
		bind:sort={sort.current}
		bind:widths={widths.current}
		bind:hidden={hidden.current}
		columns={[
			{ id: 'name', label: 'Dataset', value: (d) => d.name, hideable: false },
			{
				id: 'size',
				label: 'Size',
				value: (d) => d.size,
				format: (d) => bytes(d.size),
				align: 'end'
			}
		]}
	/>
</div>
