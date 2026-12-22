<script lang="ts">
	import ViewBar, { type ViewFilter } from './ViewBar.svelte';

	let {
		filters,
		onfilter,
		onclear
	}: { filters: ViewFilter[]; onfilter?: () => void; onclear?: () => void } = $props();
	let search = $state('');
</script>

<div class="w-[1200px] max-w-full">
	<ViewBar
		views={[
			{ id: 'all', label: 'All runs', href: '/runs' },
			{ id: 'active', label: 'Active', href: '/runs?view=active' }
		]}
		view="active"
		{filters}
		{onfilter}
		{onclear}
		count="128 runs"
		bind:search
	>
		{#snippet display()}<p data-testid="display">Columns</p>{/snippet}
	</ViewBar>
	<p data-testid="search">{search}</p>
</div>
