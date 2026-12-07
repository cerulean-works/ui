<script lang="ts">
	import { DataTable } from '@cerulean-works/ui';

	const checkpoints = [
		{ step: 12000, path: 'ckpt/step-12000', size: 16.1, saved: new Date('2026-12-06T21:40') },
		{ step: 8000, path: 'ckpt/step-8000', size: 16.1, saved: new Date('2026-12-06T14:05') },
		{ step: 4000, path: 'ckpt/step-4000', size: 16.0, saved: new Date('2026-12-06T06:31') }
	];
</script>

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
			format: (c) => `${c.size.toFixed(1)} GB`,
			align: 'end',
			sortable: false
		},
		{
			id: 'saved',
			label: 'Saved',
			value: (c) => c.saved,
			format: (c) => c.saved.toLocaleString('en', { dateStyle: 'medium', timeStyle: 'short' }),
			align: 'end',
			sortable: false
		}
	]}
/>
