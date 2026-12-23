<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { detailPane } from './pane.svelte.js';
	import { words } from '../words/index.js';

	/**
	 * Hides or shows the detail pane, as `]` does: at the right of the page's view bar. Its name
	 * says what a press does, so it carries no pressed state that would contradict it.
	 */
	const name = $derived(
		detailPane.open ? words().hidePane(words().properties) : words().showPane(words().properties)
	);
</script>

<Button
	variant={detailPane.open ? 'quiet-on' : 'quiet'}
	size="icon-bar"
	icon="panel-right"
	class="max-md:hidden"
	aria-label={name}
	onclick={() => (detailPane.open = !detailPane.open)}
	{@attach hint(`${name}  ]`)}
/>
