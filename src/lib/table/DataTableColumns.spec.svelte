<script lang="ts">
	import DataTable, { type DataTableColumn } from './DataTable.svelte';

	interface Host {
		id: string;
		name: string;
		site: string;
		tags: string[];
		bytes: bigint;
	}
	const rows: Host[] = [
		{ id: 'a', name: 'static.crates.io', site: 'rust', tags: ['cdn'], bytes: 10n },
		{ id: 'b', name: 'pypi.org', site: 'rust', tags: ['index'], bytes: 20n }
	];
	const columns: DataTableColumn<Host>[] = [
		{ id: 'name', label: 'Host', value: (h) => h.name },
		// Every row is rust, but the header holds the filter that made it so: it stays.
		{ id: 'site', label: 'Site', value: (h) => h.site, cell: site, hideSame: true, head: siteHead },
		{ id: 'tags', label: 'Tags', value: (h) => new Set(h.tags), hideSame: true },
		{ id: 'bytes', label: 'Bytes', value: (h) => h.bytes, hideSame: true }
	];
</script>

{#snippet site(h: Host)}{h.site}{/snippet}
{#snippet siteHead(c: DataTableColumn<Host>)}
	<span>{c.label}</span><button type="button" data-testid="site-filter">Filter</button>
{/snippet}

<div style:width="900px">
	<DataTable {rows} key={(h) => h.id} rowLabel={(h) => h.name} {columns} />
</div>
