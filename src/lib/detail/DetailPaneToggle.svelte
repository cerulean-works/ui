<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { findKeymap } from '../keys/keymap.svelte.js';
	import { detailPane } from './pane.svelte.js';

	/** Hides or shows the detail pane, as `]` does: at the right of the page's view bar. */
	const name = $derived(detailPane.open ? 'Hide properties' : 'Show properties');
	const keymap = findKeymap();
	const keys = $derived(keymap?.lookup('toggle-details') ?? ']');
</script>

<Button
	variant={detailPane.open ? 'quiet-on' : 'quiet'}
	size="icon-bar"
	icon="panel-right"
	class="max-md:hidden"
	aria-label={name}
	aria-pressed={detailPane.open}
	data-detail-toggle
	onclick={() => (detailPane.open = !detailPane.open)}
	{@attach hint(`${name}  ${keys}`)}
/>
