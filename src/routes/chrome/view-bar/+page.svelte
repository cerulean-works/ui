<script lang="ts">
	import { Page, Segmented, ViewBar, type ViewFilter } from '@cerulean-works/ui';
	import { browser } from '$app/environment';
	import { page } from '$app/state';

	// A runs list's bar: its views in the URL, two filters in use, the count and a search.
	// The view is in the URL; the gallery is prerendered, where it has no query to read.
	const view = $derived((browser && page.url.searchParams.get('view')) || 'all');
	const here = page.url.pathname;
	const views = [
		{ id: 'all', label: 'All runs', href: here },
		{ id: 'active', label: 'Active', href: `${here}?view=active` },
		{ id: 'mine', label: 'Mine', href: `${here}?view=mine` }
	];

	let filters = $state<ViewFilter[]>([]);
	const remove = (id: string) => (filters = filters.filter((f) => f.id !== id));
	const add = () => {
		const next = [
			{ id: 'state', field: 'State', op: 'is any of', value: '2 states' },
			{ id: 'owner', field: 'Owner', value: 'bert' },
			{ id: 'project', field: 'Project', value: 'pretrain-350m' }
		].find((f) => !filters.some((g) => g.id === f.id));
		if (next) filters = [...filters, { ...next, onremove: () => remove(next.id) }];
	};

	let search = $state('');
	let grouping = $state('none');
</script>

<div class="h-80 overflow-hidden rounded-lg border">
	<Page title="Runs" width="full">
		{#snippet toolbar()}
			<ViewBar
				{views}
				{view}
				{filters}
				onfilter={add}
				onclear={() => (filters = [])}
				count="{128 - filters.length * 31} runs"
				bind:search
			>
				{#snippet display()}
					<div class="grid gap-2 text-body">
						<span class="text-small text-muted-foreground">Grouping</span>
						<Segmented
							label="Grouping"
							bind:value={grouping}
							options={[
								{ value: 'none', label: 'None' },
								{ value: 'state', label: 'State' },
								{ value: 'project', label: 'Project' }
							]}
						/>
					</div>
				{/snippet}
			</ViewBar>
		{/snippet}
		<p class="text-body text-muted-foreground">
			View <span class="text-foreground">{view}</span>, search “{search}”, grouped by {grouping}.
		</p>
	</Page>
</div>
