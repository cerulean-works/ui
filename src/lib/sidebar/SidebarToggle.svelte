<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { findKeymap } from '../keys/keymap.svelte.js';
	import { getSidebar } from './state.svelte.js';

	/**
	 * Hides or shows the sidebar, as `[` does: in the sidebar's header while it shows, and at the
	 * page header's left while it is hidden, so it stays by the header either way.
	 */
	const sidebar = getSidebar();
	const keymap = findKeymap();
	const name = $derived(sidebar.shown ? 'Hide sidebar' : 'Show sidebar');
	// Its keys as the keymap has them, never typed here.
	const keys = $derived(keymap?.lookup('toggle-sidebar') ?? '[');
</script>

<Button
	variant="ghost"
	size="icon-bar"
	icon="panel-left"
	aria-label={name}
	data-sidebar-toggle
	onclick={() => sidebar.toggle()}
	{@attach hint(`${name}  ${keys}`)}
/>
