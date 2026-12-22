<script lang="ts">
	import {
		Button,
		CommandPalette,
		KeyboardLayer,
		Keymap,
		PaletteController,
		setKeymap,
		setPalette,
		type CommandItem
	} from '@cerulean-works/ui';

	// Flock's palette at a large org's size, to time typing against: 40 projects (one with a
	// description of 8,823 characters, as Flock's org page had), 500 runs on the page, 205
	// datasets and 43 models from the background walk.
	const WORDS = 'the proxy recipe trains a small model on imprint data to predict which mixture of '
		.concat('pretraining sources gives the best downstream score across seeds and tasks')
		.split(' ');
	const DESCRIPTION = Array.from(
		{ length: 1600 },
		(_, i) => WORDS[(i * 7 + (i >> 3)) % WORDS.length]
	)
		.join(' ')
		.slice(0, 8823);

	let last = $state('nothing yet');
	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (last = `went to ${href}`),
			places: [
				{ id: 'home', label: 'Home', href: '/acme', key: 'G H', icon: 'house' },
				{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R', icon: 'activity' },
				{ id: 'datasets', label: 'Datasets', href: '/acme/datasets', key: 'G D', icon: 'database' }
			]
		})
	);
	const palette = setPalette(new PaletteController({ keymap }));

	const rows = (group: string, names: string[], more: Partial<CommandItem> = {}) =>
		names.map((name): CommandItem => ({
			id: name,
			label: name,
			group,
			href: `/acme/${name}`,
			...more
		}));
	const projects = Array.from({ length: 40 }, (_, i) =>
		i === 7 ? 'proxy-recipe' : `project-${i}`
	);
	palette.source({
		id: 'projects',
		items: () =>
			rows('Projects', projects, { icon: 'folder' }).map((row) => ({
				...row,
				keywords: row.label === 'proxy-recipe' ? [DESCRIPTION] : []
			}))
	});
	palette.source({
		id: 'runs',
		items: () =>
			rows(
				'Runs',
				Array.from({ length: 500 }, (_, i) => `imprint-${String(i).padStart(3, '0')}-lr${i % 7}`),
				{ detail: 'Finished' }
			)
	});
	palette.source({
		id: 'storage',
		items: (q) =>
			q
				? [
						...rows(
							'Datasets',
							Array.from({ length: 205 }, (_, i) => `shard-${i}_v${i % 4}`)
						),
						...rows(
							'Models',
							Array.from({ length: 43 }, (_, i) => `qwen-${i}-instruct`)
						)
					]
				: []
	});
</script>

<KeyboardLayer onpalette={() => palette.toggle()} />
<CommandPalette />

<div class="grid max-w-xl gap-3">
	<p class="text-body text-muted-foreground">
		788 rows at the top level and one project described in 8,823 characters: the size at which
		Flock's palette once lagged. Typing should paint within a frame.
	</p>
	<div class="flex items-center gap-3">
		<Button onclick={() => palette.show()}>Open the palette</Button>
		<span class="text-small text-muted-foreground">Last: {last}</span>
	</div>
</div>
