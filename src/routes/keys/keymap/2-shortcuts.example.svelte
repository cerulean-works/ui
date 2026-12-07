<script lang="ts">
	import { KeyboardLayer, Keymap, Keys, setKeymap } from '@cerulean-works/ui';

	let ran = $state<string | null>(null);
	let selected = $state(0);

	const keymap = setKeymap(
		new Keymap({
			navigate: () => {},
			places: [{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R' }],
			shortcuts: [
				{
					id: 'sidebar',
					label: 'Hide or show the sidebar',
					keys: '[',
					run: () => (ran = 'Sidebar')
				},
				{ id: 'next', label: 'Next row', keys: 'J', group: 'Lists' },
				{ id: 'previous', label: 'Previous row', keys: 'K', group: 'Lists' }
			]
		})
	);

	// A page's own shortcuts: registered while it is shown, gone when it unmounts.
	$effect(() =>
		keymap.register({
			shortcuts: [
				{ id: 'new-run', label: 'New run', keys: 'N', group: 'Runs', run: () => (ran = 'New run') },
				{
					id: 'tag',
					label: 'Tag the selected runs',
					keys: 'T',
					group: 'Runs',
					when: () => selected > 0,
					run: () => (ran = `Tag ${selected} runs`)
				}
			]
		})
	);
</script>

<KeyboardLayer onsheet={() => (ran = 'Shortcut sheet')} />

<div class="grid max-w-80 gap-4">
	{#each keymap.groups() as group (group.name)}
		<section class="grid gap-1">
			<h3 class="text-small font-medium text-muted-foreground">{group.name}</h3>
			{#each group.items as item (item.id)}
				<div class="flex items-center justify-between text-body">
					{item.label}
					<Keys keys={item.keys} />
				</div>
			{/each}
		</section>
	{/each}
	<div class="flex items-center gap-3 text-small text-muted-foreground">
		<label class="flex items-center gap-1.5">
			<input type="checkbox" onchange={(e) => (selected = e.currentTarget.checked ? 3 : 0)} />
			3 runs selected
		</label>
		<span class="ml-auto">Ran: <span class="text-foreground">{ran ?? 'nothing yet'}</span></span>
	</div>
</div>
