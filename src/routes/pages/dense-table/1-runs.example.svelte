<script lang="ts">
	import { Button, DataTable, type DataTableColumn, type DataTableSort } from '@cerulean-works/ui';
	import { runs, type Run, type RunState } from './runs.ts';

	const DOT: Record<RunState, string> = {
		running: 'bg-state-running',
		queued: 'bg-state-idle',
		finished: 'bg-state-finished',
		failed: 'bg-state-failed',
		preempted: 'bg-state-preempting'
	};

	function duration(seconds: number | null) {
		if (seconds === null) return '';
		const h = Math.floor(seconds / 3600);
		const m = Math.floor((seconds % 3600) / 60);
		return h ? `${h}h ${m}m` : `${m}m`;
	}

	const columns: DataTableColumn<Run>[] = [
		{ id: 'name', label: 'Name', value: (r) => r.name, hideable: false, minWidth: 160 },
		{ id: 'state', label: 'State', value: (r) => r.state, cell: stateCell, width: 112 },
		{ id: 'project', label: 'Project', value: (r) => r.project, width: 148 },
		{ id: 'owner', label: 'Owner', value: (r) => r.owner, width: 96 },
		{ id: 'gpus', label: 'GPUs', value: (r) => r.gpus, align: 'end' },
		{
			id: 'runtime',
			label: 'Runtime',
			value: (r) => r.runtime,
			format: (r) => duration(r.runtime),
			align: 'end'
		},
		{
			id: 'loss',
			label: 'Loss',
			value: (r) => r.loss,
			format: (r) => r.loss?.toFixed(3) ?? '',
			align: 'end'
		},
		{
			id: 'created',
			label: 'Created',
			value: (r) => r.created,
			format: (r) => r.created.toLocaleDateString('en', { month: 'short', day: 'numeric' }),
			align: 'end'
		},
		{ id: 'tags', label: 'Tags', value: (r) => r.tags.join(' '), cell: tagsCell, sortable: false }
	];

	// An app keeps these where it likes (a cookie, localStorage, the URL).
	let sort = $state<DataTableSort | null>({ id: 'created', desc: true });
	let selected = $state<string[]>([]);
	let widths = $state<Record<string, number>>({});
	let hidden = $state<string[]>(['owner']);
</script>

{#snippet stateCell(run: Run)}
	<span class="flex items-center gap-2 capitalize">
		<span class={['size-2 shrink-0 rounded-full', DOT[run.state]]}></span>
		{run.state}
	</span>
{/snippet}

{#snippet tagsCell(run: Run)}
	<!-- Two tags, then a count: a third would be cut mid-word in a narrow column. -->
	<span class="flex min-w-0 gap-1">
		{#each run.tags.slice(0, 2) as tag (tag)}
			<span class="truncate rounded-xs bg-muted px-1.5 text-small text-subtle">{tag}</span>
		{/each}
		{#if run.tags.length > 2}
			<span class="flex-none text-small text-muted-foreground">+{run.tags.length - 2}</span>
		{/if}
	</span>
{/snippet}

<div class="-m-6 flex h-160 flex-col">
	<header class="flex h-11 shrink-0 items-center gap-2 border-b border-divider px-4">
		<span class="text-subtle">Flock</span>
		<span class="text-faint">/</span>
		<h1 class="font-medium">Runs</h1>
		<span class="text-small text-muted-foreground tabular-nums">{runs.length}</span>
		<div class="ml-auto flex items-center gap-1">
			<Button variant="quiet" size="bar" icon="list-filter">Filter</Button>
			<Button variant="quiet" size="bar" icon="sliders-horizontal">Display</Button>
			<Button variant="primary" size="bar" icon="plus">New run</Button>
		</div>
	</header>
	{#if selected.length}
		<div
			class="flex h-9 shrink-0 items-center gap-2 border-b border-divider bg-card px-4 text-small"
		>
			<span class="tabular-nums">{selected.length} selected</span>
			<Button variant="quiet" size="xs" icon="git-compare-arrows">Compare</Button>
			<Button variant="quiet" size="xs" icon="archive">Archive</Button>
			<Button variant="quiet" size="xs" class="ml-auto" onclick={() => (selected = [])}>
				Clear
			</Button>
		</div>
	{/if}
	<DataTable
		class="min-h-0 flex-1"
		label="Runs"
		rows={runs}
		key={(r) => r.id}
		rowLabel={(r) => r.name}
		{columns}
		bind:sort
		bind:selected
		bind:widths
		bind:hidden
		onrowclick={() => {}}
	/>
</div>
