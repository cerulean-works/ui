<script lang="ts">
	import { DataTable } from '@cerulean-works/ui';

	const runs: { id: string; name: string; gpus: number }[] = [];
</script>

<DataTable
	label="Runs"
	rows={runs}
	key={(r) => r.id}
	columns={[
		{ id: 'name', label: 'Name', value: (r) => r.name },
		{ id: 'gpus', label: 'GPUs', value: (r) => r.gpus, align: 'end' }
	]}
>
	{#snippet empty()}
		<p class="text-muted-foreground">No runs in this project yet.</p>
	{/snippet}
</DataTable>
