<script lang="ts">
	import {
		Button,
		CommandPalette,
		KeyboardLayer,
		Keymap,
		Keys,
		PaletteController,
		ceruleanSites,
		setKeymap,
		setPalette,
		type Level
	} from '@cerulean-works/ui';

	const PROJECTS = [
		{ name: 'pretrain-350m', prefix: 'lr-sweep', runs: 64 },
		{ name: 'llama-3-8b-sft', prefix: 'sft-seed', runs: 12 },
		{ name: 'bank-eval', prefix: 'bank-eval-v', runs: 5 }
	];

	let last = $state('nothing yet');
	let theme = $state('System');

	// In an app, in the root layout: `navigate: (href) => goto(href)`.
	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (last = `went to ${href}`),
			places: [
				{ id: 'home', label: 'Home', href: '/acme', key: 'G H', icon: 'house' },
				{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R', icon: 'activity' },
				{ id: 'evals', label: 'Evals', href: '/acme/evals', key: 'G E', icon: 'trophy' },
				{ id: 'settings', label: 'Settings', href: '/acme/settings', key: 'G ,', icon: 'settings' }
			],
			shortcuts: [
				{ id: 'new-run', label: 'New run', keys: 'N', run: () => (last = 'new run') },
				{ id: 'copy-link', label: 'Copy link', keys: '⌘ ⇧ C', run: () => (last = 'copied') }
			]
		})
	);
	const palette = setPalette(new PaletteController({ keymap }));

	const themes: Level = {
		id: 'theme',
		label: 'Change theme',
		items: () =>
			(['Light', 'Dark', 'System'] as const).map((name) => ({
				id: name,
				label: name,
				group: 'Theme',
				icon: ({ Light: 'sun', Dark: 'moon', System: 'monitor' } as const)[name],
				checked: theme === name,
				run: () => (theme = name)
			}))
	};

	/** A project's runs, searched on the server as you type: here, 300ms away. */
	const runsOf = (project: string, prefix: string, count: number): Level => ({
		id: `runs:${project}`,
		label: project,
		searched: true,
		async load(query, signal) {
			await new Promise((resolve, reject) => {
				const timer = setTimeout(resolve, 300);
				signal.addEventListener('abort', () => (clearTimeout(timer), reject(signal.reason)));
			});
			return Array.from({ length: count }, (_, i) => `${prefix}-${i + 1}`)
				.filter((name) => name.includes(query))
				.map((name, i) => ({
					id: name,
					label: name,
					group: 'Runs',
					detail: i % 6 ? 'Finished' : 'Running',
					color: i % 6 ? 'var(--state-finished)' : 'var(--state-running)',
					href: `/acme/${project}/runs/${name}`
				}));
		}
	});

	// Cerulean's other sites, found by name once something is typed.
	palette.source(ceruleanSites('flock'));

	palette.source({
		id: 'actions',
		items: () => [
			{ id: 'new-run', label: 'New run', group: 'Actions', icon: 'plus', shortcut: 'new-run' },
			{
				id: 'copy-link',
				label: 'Copy link',
				group: 'Actions',
				icon: 'link',
				shortcut: 'copy-link'
			},
			{
				id: 'theme',
				label: 'Change theme',
				group: 'Actions',
				icon: 'sun-moon',
				level: () => themes
			},
			{
				id: 'archive',
				label: 'Archive project',
				group: 'Actions',
				icon: 'archive',
				detail: 'Owners only',
				disabled: true
			},
			{
				id: 'delete',
				label: 'Delete run',
				group: 'Actions',
				icon: 'trash',
				detail: 'lr-sweep-17',
				danger: true,
				run: () => (last = 'deleted lr-sweep-17')
			}
		]
	});
	palette.source({
		id: 'projects',
		items: () =>
			PROJECTS.map(({ name, prefix, runs }) => ({
				id: name,
				label: name,
				group: 'Projects',
				icon: 'folder',
				detail: `${runs} runs`,
				href: `/acme/${name}`,
				level: () => runsOf(name, prefix, runs)
			}))
	});
</script>

<KeyboardLayer onpalette={() => palette.toggle()} />
<CommandPalette />

<div class="flex flex-wrap items-center gap-3">
	<Button icon="search" onclick={() => palette.show()}>
		Search or jump to… <Keys keys="⌘ K" />
	</Button>
	<span class="text-small text-muted-foreground">
		Theme {theme}, last: <span class="text-foreground">{last}</span>
	</span>
</div>
