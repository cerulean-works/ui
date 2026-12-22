<script lang="ts">
	import {
		BOTTOM_BAR_CLEAR,
		BottomBar,
		Button,
		KeyboardLayer,
		Keymap,
		PaletteController,
		setKeymap,
		setPalette,
		type CommandItem
	} from '@cerulean-works/ui';

	// A dashboard-style app (Breadcrumbs' shape): its places, sites and passes in the bar's
	// palette, the operator's state as live status on the left, the theme on the right.
	// Places are this page with a query, so the gallery's prerender finds no dead link.
	const at = (place: string) => `/chrome/bottom-bar?at=${place}`;
	let path = $state(at('sites'));
	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (path = href),
			places: [
				{ id: 'home', label: 'Home', href: at('home'), icon: 'house', key: 'G H' },
				{ id: 'sites', label: 'Sites', href: at('sites'), icon: 'globe', key: 'G T' },
				{ id: 'settings', label: 'Settings', href: at('settings'), icon: 'settings', key: 'G S' },
				{ id: 'nodes', label: 'Nodes', href: at('nodes'), icon: 'server', nav: false }
			]
		})
	);
	const palette = setPalette(new PaletteController({ keymap, variant: 'bar' }));

	const SITES = ['github', 'gitlab', 'codeberg', 'sourcehut', 'gitea', 'bitbucket', 'savannah'];
	palette.source({
		id: 'sites',
		items: () =>
			SITES.map((name, i): CommandItem => ({
				id: name,
				label: name,
				group: 'Sites',
				detail: `${(i + 2) * 113} passes`,
				icon: 'globe',
				href: at(`sites/${name}`),
				// Tab looks inside a site: its passes, read live.
				level: () => ({
					id: `passes-${name}`,
					label: name,
					items: () =>
						Array.from({ length: 3 + (i % 4) * 4 }, (_, n) => ({
							id: `${name}-${n}`,
							label: `Pass ${n + 1}`,
							group: 'Passes',
							href: at(`sites/${name}/passes/${n + 1}`)
						}))
				})
			}))
	});
	// A level read from a server: its rows arrive after a beat.
	palette.source({
		id: 'nodes',
		items: () => [
			{
				id: 'nodes',
				label: 'Browse nodes',
				group: 'Nodes',
				icon: 'server',
				level: () => ({
					id: 'nodes',
					label: 'Nodes',
					load: () =>
						new Promise<CommandItem[]>((done) =>
							setTimeout(
								() =>
									done(
										Array.from({ length: 9 }, (_, n) => ({
											id: `node-${n}`,
											label: `node-${String(n + 1).padStart(2, '0')}`,
											group: 'Nodes',
											href: at(`nodes/${n + 1}`)
										}))
									),
								400
							)
						)
				})
			}
		]
	});
	palette.source({
		id: 'ask',
		items: (query) =>
			query.trim()
				? [
						{
							id: 'ask',
							label: `Ask the operator: “${query.trim()}”`,
							group: 'Operator',
							icon: 'sparkles',
							write: true,
							run: () => (path = at(`operator?ask=${encodeURIComponent(query.trim())}`))
						}
					]
				: []
	});

	let dark = $state(false);
</script>

<KeyboardLayer onpalette={() => palette.toggle()} />

<div class="grid gap-3 pt-4" style:padding-bottom="{BOTTOM_BAR_CLEAR}px">
	<p class="text-body text-muted-foreground">
		The bar sits at the window's foot. Press <span class="text-foreground">⌘ K</span> or
		<span class="text-foreground">/</span>, or click its field. At
		<span class="font-mono text-foreground">{path}</span>.
	</p>
	<div>
		<Button variant="secondary" onclick={() => palette.show()}>Open the bar</Button>
	</div>
</div>

<BottomBar {path}>
	{#snippet status()}
		<span class="flex h-8 flex-none items-center gap-1.5 rounded-lg px-2 text-small">
			<span class="size-1.5 rounded-full bg-state-running"></span>
			<span class="text-muted-foreground max-sm:sr-only">Operator running</span>
		</span>
	{/snippet}
	{#snippet actions()}
		<Button
			variant="ghost"
			size="icon"
			aria-label={dark ? 'Light theme' : 'Dark theme'}
			icon={dark ? 'sun' : 'moon'}
			onclick={() => {
				dark = !dark;
				document.documentElement.classList.toggle('dark', dark);
			}}
		/>
	{/snippet}
</BottomBar>
