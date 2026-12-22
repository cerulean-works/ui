<script lang="ts">
	import {
		KeyboardLayer,
		Keymap,
		PageHeader,
		Sidebar,
		SidebarState,
		SidebarToggle,
		setKeymap,
		setSidebar
	} from '@cerulean-works/ui';

	// A navigation app's chrome (Flock's shape): its places in the sidebar, `[` or the toggle
	// hides it fully and at once, and the page takes the width in the same frame. Places are this
	// page with a query, so the gallery's prerender finds no dead link.
	const at = (place: string) => `/chrome/sidebar?at=${place}`;
	let path = $state(at('runs'));
	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (path = href),
			places: [
				{ id: 'inbox', label: 'Inbox', href: at('inbox'), icon: 'inbox', key: 'G I' },
				{ id: 'runs', label: 'Runs', href: at('runs'), icon: 'play', key: 'G R' },
				{ id: 'datasets', label: 'Datasets', href: at('datasets'), icon: 'database', key: 'G D' },
				{ id: 'settings', label: 'Settings', href: at('settings'), icon: 'settings', key: 'G S' }
			]
		})
	);
	setSidebar(new SidebarState({ key: 'gallery' }));
</script>

<KeyboardLayer {keymap} />

<div class="flex h-[32rem] overflow-hidden rounded-lg border">
	<Sidebar {path}>
		{#snippet header()}<span class="flex-1 px-2 text-body font-medium">Acme</span><SidebarToggle
			/>{/snippet}
	</Sidebar>
	<main class="flex min-w-0 flex-1 flex-col bg-background">
		<PageHeader title="Runs" />
		<p class="p-5 text-body text-muted-foreground">
			Press <span class="text-foreground">[</span> to hide or show the sidebar. At
			<span class="font-mono text-foreground">{path}</span>.
		</p>
	</main>
</div>
