<script lang="ts">
	import {
		Button,
		CommandPalette,
		DataTable,
		DropdownMenu,
		KeyboardLayer,
		Keymap,
		PaletteController,
		ShortcutSheet,
		Time,
		listKeys,
		setKeymap,
		setPalette,
		toast,
		type CommandItem
	} from '@cerulean-works/ui';

	interface Run {
		id: string;
		name: string;
		state: string;
		started: number;
	}

	const now = Date.now();
	let runs = $state<Run[]>([
		{ id: 'r1', name: 'lr-sweep-1', state: 'Finished', started: now - 5 * 3_600_000 },
		{ id: 'r2', name: 'lr-sweep-2', state: 'Running', started: now - 40 * 60_000 },
		{ id: 'r3', name: 'bank-eval-v2', state: 'Failed', started: now - 2 * 86_400_000 },
		{ id: 'r4', name: 'mix-w0.8', state: 'Queued', started: now - 90_000 }
	]);
	let last = $state('nothing yet');
	let sheet = $state(false);

	function archive(run: Run) {
		const at = runs.indexOf(run);
		runs = runs.filter((r) => r !== run);
		toast.undo(`Archived ${run.name}`, () => runs.splice(at, 0, run));
	}

	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (last = `went to ${href}`),
			shortcuts: [{ id: 'new-run', label: 'New run', keys: 'N', run: () => (last = 'new run') }]
		})
	);
	const palette = setPalette(new PaletteController({ keymap }));

	/** A run as a palette row: ⌘ K on its table row lists these actions. */
	const itemOf = (run: Run): CommandItem => ({
		id: run.id,
		label: run.name,
		group: 'Runs',
		run: () => (last = `opened ${run.name}`),
		actions: () => [
			{ id: 'archive', label: 'Archive', group: '', icon: 'archive', run: () => archive(run) }
		]
	});

	// ⌘ K with no row in the cursor: the page's commands and its runs.
	palette.source({
		id: 'actions',
		items: () => [
			{
				id: 'new-run',
				label: 'New run',
				group: 'Actions',
				icon: 'plus',
				shortcut: 'new-run',
				run: () => (last = 'new run')
			}
		]
	});
	palette.source({ id: 'runs', items: () => runs.map(itemOf) });

	// Both of the gallery's panes draw this example: only the light one listens for keys.
	let listening = $state(false);
</script>

<div
	class="grid gap-3"
	{@attach (node) => void (listening = !!node.closest('[data-mode="light"]'))}
>
	{#if listening}
		<KeyboardLayer onpalette={() => palette.toggle()} onsheet={() => (sheet = true)} />
		<CommandPalette />
		<ShortcutSheet bind:open={sheet} />
	{/if}
	<div class="flex items-center gap-2">
		<Button
			size="sm"
			icon="plus"
			onclick={() => (last = 'new run')}
			{@attach keymap.action('new-run')}
		>
			New run
		</Button>
		<span class="ml-auto text-small text-muted-foreground">Ran: {last}</span>
	</div>
	<div
		{@attach listKeys({
			keymap,
			actions: (row) => {
				const run = runs.find((r) => r.id === row.dataset.key);
				if (run) palette.showActions(itemOf(run));
			}
		})}
	>
		<DataTable
			label="Runs"
			rows={runs}
			key={(r) => r.id}
			rowLabel={(r) => r.name}
			onrowclick={(r) => (last = `opened ${r.name}`)}
			columns={[
				{ id: 'name', label: 'Run', value: (r) => r.name, hideable: false },
				{ id: 'state', label: 'State', value: (r) => r.state },
				{ id: 'started', label: 'Started', value: (r) => r.started, align: 'end', cell: started }
			]}
		>
			{#snippet menu(run)}
				<DropdownMenu.Item icon="archive" onSelect={() => archive(run)}>Archive</DropdownMenu.Item>
			{/snippet}
		</DataTable>
	</div>
</div>

{#snippet started(run: Run)}<Time value={run.started} class="text-muted-foreground" />{/snippet}
