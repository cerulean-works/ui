<script lang="ts">
	import * as DropdownMenu from '../dropdown-menu/index.js';
	import DataTable, { type DataTableColumn } from './DataTable.svelte';

	interface Host {
		id: string;
		name: string;
		site: string;
		passes: number;
	}

	let {
		rows,
		dense = false,
		width = 1100,
		menuFor,
		hideSame = false,
		hidden,
		from = 'lg',
		onclear
	}: {
		rows: Host[];
		dense?: boolean;
		width?: number;
		menuFor?: string;
		hideSame?: boolean;
		hidden?: string[];
		from?: 'lg' | number;
		onclear?: () => void;
	} = $props();

	const columns: DataTableColumn<Host>[] = $derived([
		{ id: 'name', label: 'Host', value: (h) => h.name, hint: 'The host crawled' },
		{ id: 'site', label: 'Site', value: (h) => h.site, from, hideSame },
		{ id: 'passes', label: 'Passes', value: (h) => h.passes, align: 'end' }
	]);
	let expanded = $state<string[]>([]);
	let picked = $state('');
</script>

<div style:width="{width}px">
	<DataTable
		{rows}
		key={(h) => h.id}
		rowLabel={(h) => h.name}
		{columns}
		{dense}
		{onclear}
		{hidden}
		bind:expanded
		hasMenu={(h) => !menuFor || h.id === menuFor}
	>
		{#snippet lead()}<span data-testid="lead">•</span>{/snippet}
		{#snippet menu(h)}<DropdownMenu.Item onSelect={() => (picked = h.id)}>
				Pause
			</DropdownMenu.Item>{/snippet}
		{#snippet expand(h)}<p data-testid="detail">{h.name} detail</p>{/snippet}
		{#snippet empty()}<p data-testid="empty">No hosts</p>{/snippet}
		{#snippet footer()}<p data-testid="footer">Show more</p>{/snippet}
	</DataTable>
</div>
<p data-testid="picked">{picked}</p>
