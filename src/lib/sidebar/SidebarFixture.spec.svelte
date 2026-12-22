<script lang="ts">
	import KeyboardLayer from '../keys/KeyboardLayer.svelte';
	import PageHeader from '../page/PageHeader.svelte';
	import { setKeymap, type Keymap } from '../keys/keymap.svelte.js';
	import Sidebar from './Sidebar.svelte';
	import SidebarToggle from './SidebarToggle.svelte';
	import { setSidebar, type SidebarState } from './state.svelte.js';

	let { keymap, sidebar, path }: { keymap: Keymap; sidebar: SidebarState; path: string } = $props();
	// Set once, as a root layout does.
	// svelte-ignore state_referenced_locally
	setKeymap(keymap);
	// svelte-ignore state_referenced_locally
	setSidebar(sidebar);
</script>

<KeyboardLayer {keymap} />
<div class="flex h-[600px] w-[1200px]">
	<Sidebar {path}>
		{#snippet header()}<span class="flex-1">Acme</span><SidebarToggle />{/snippet}
	</Sidebar>
	<main data-testid="main" class="min-w-0 flex-1"><PageHeader title="Runs" /></main>
</div>
