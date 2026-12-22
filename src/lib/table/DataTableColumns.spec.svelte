<script lang="ts">
	import DataTable, { type DataTableColumn } from './DataTable.svelte';

	interface Host {
		id: string;
		name: string;
		site: string;
	}
	const rows: Host[] = [
		{ id: 'a', name: 'static.crates.io', site: 'rust' },
		{ id: 'b', name: 'pypi.org', site: 'python' }
	];
	const columns: DataTableColumn<Host>[] = [
		{ id: 'name', label: 'Host', value: (h) => h.name },
		{ id: 'site', label: 'Site', cell: site, hideSame: true, head: siteHead }
	];
</script>

{#snippet site(h: Host)}{h.site}{/snippet}
{#snippet siteHead(c: DataTableColumn<Host>)}
	<span>{c.label}</span><button type="button" data-testid="site-filter">Filter</button>
{/snippet}

<div style:width="900px">
	<DataTable {rows} key={(h) => h.id} rowLabel={(h) => h.name} {columns} />
</div>
