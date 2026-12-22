<script lang="ts">
	import { bytes, DataTable, Time } from '@cerulean-works/ui';

	const checkpoints = [
		{ step: 12000, path: 'ckpt/step-12000', size: 16.1, saved: new Date('2026-12-06T21:40') },
		{ step: 8000, path: 'ckpt/step-8000', size: 16.1, saved: new Date('2026-12-06T14:05') },
		{ step: 4000, path: 'ckpt/step-4000', size: 16.0, saved: new Date('2026-12-06T06:31') }
	];
</script>

<!-- Times through Time: `3h ago`, the exact time on hover. -->
{#snippet saved(c: (typeof checkpoints)[number])}<Time value={c.saved} />{/snippet}

<DataTable
	label="Checkpoints"
	rows={checkpoints}
	key={(c) => c.path}
	columns={[
		{ id: 'path', label: 'Checkpoint', value: (c) => c.path, sortable: false },
		{ id: 'step', label: 'Step', value: (c) => c.step, align: 'end', sortable: false },
		{
			id: 'size',
			label: 'Size',
			value: (c) => c.size,
			format: (c) => bytes(c.size * 1e9),
			align: 'end',
			sortable: false
		},
		{
			id: 'saved',
			label: 'Saved',
			value: (c) => c.saved,
			cell: saved,
			align: 'end',
			sortable: false
		}
	]}
/>
