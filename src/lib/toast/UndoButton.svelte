<script lang="ts">
	import Keys from '../keys/Keys.svelte';
	import { ACTION_BUTTON, UNDO_KEYS } from './action.js';

	/**
	 * The undo toast's button: the word and its keys, so the shortcut is learnt where it is used.
	 * Drawn by sonner as the toast's whole action (a label alone is printed as text).
	 */
	let { onclick }: { onclick: () => void } = $props();
</script>

<button
	type="button"
	data-button
	class={[ACTION_BUTTON, 'inline-flex! items-center gap-1.5']}
	{onclick}
>
	Undo <Keys keys={UNDO_KEYS} />
</button>
