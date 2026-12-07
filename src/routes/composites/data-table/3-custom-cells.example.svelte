<script lang="ts">
	import { DataTable, type DataTableColumn } from '@cerulean-works/ui';

	interface Crawl {
		id: string;
		site: string;
		state: 'running' | 'finished' | 'failed';
		done: number;
		pages: number;
	}

	const crawls: Crawl[] = [
		{ id: 'c1', site: 'docs.python.org', state: 'running', done: 6120, pages: 9800 },
		{ id: 'c2', site: 'arxiv.org/list/cs.CL', state: 'finished', done: 14200, pages: 14200 },
		{ id: 'c3', site: 'huggingface.co/papers', state: 'failed', done: 310, pages: 2400 }
	];

	const DOT = {
		running: 'bg-state-running',
		finished: 'bg-state-finished',
		failed: 'bg-state-failed'
	};

	const columns: DataTableColumn<Crawl>[] = [
		{ id: 'site', label: 'Site', value: (c) => c.site, hideable: false },
		{ id: 'state', label: 'State', value: (c) => c.state, cell: stateCell },
		{
			id: 'progress',
			label: 'Progress',
			value: (c) => c.done / c.pages,
			cell: progress,
			width: 200
		}
	];
</script>

{#snippet stateCell(c: Crawl)}
	<span class="flex items-center gap-2 capitalize">
		<span class={['size-2 rounded-full', DOT[c.state]]}></span>
		{c.state}
	</span>
{/snippet}

{#snippet progress(c: Crawl)}
	<span class="flex w-full items-center gap-2">
		<span class="h-1 flex-1 overflow-hidden rounded-full bg-muted">
			<span class="block h-full bg-primary" style:width="{(c.done / c.pages) * 100}%"></span>
		</span>
		<span class="w-9 text-right text-small text-muted-foreground tabular-nums">
			{Math.round((c.done / c.pages) * 100)}%
		</span>
	</span>
{/snippet}

<DataTable label="Crawls" rows={crawls} key={(c) => c.id} {columns} />
