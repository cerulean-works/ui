<script lang="ts">
	import { UNDO_KEYS } from './action.js';

	/**
	 * The undo toast's button: the word and, dim and unboxed, its keys, so the shortcut is learnt
	 * where it is used. A ghost button: the toast is the surface. Drawn by sonner as the toast's
	 * whole action (a label alone is printed as text).
	 */
	let { onclick }: { onclick: () => void } = $props();
</script>

<button
	type="button"
	data-button
	class="inline-flex! h-7! items-center gap-1.5 rounded-md! px-2! text-small! font-medium! text-foreground! hover:bg-muted!"
	{onclick}
>
	Undo <span class="font-normal text-muted-foreground">{UNDO_KEYS.replace(' ', '')}</span>
</button>
