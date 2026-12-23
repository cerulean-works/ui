<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { getSidebar } from './state.svelte.js';
	import { words } from '../words/index.js';

	/**
	 * Hides or shows the sidebar, as `[` does: in the sidebar's header while it shows, and at the
	 * page header's left while it is hidden, so it stays by the header either way.
	 */
	const sidebar = getSidebar();
	const name = $derived(sidebar.shown ? words().hideSidebar : words().showSidebar);
</script>

<Button
	variant="ghost"
	size="icon-bar"
	icon="panel-left"
	aria-label={name}
	onclick={() => sidebar.toggle()}
	{@attach hint(`${name}  [`)}
/>
