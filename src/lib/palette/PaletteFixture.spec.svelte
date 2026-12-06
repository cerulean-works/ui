<script lang="ts">
	import KeyboardLayer from '../keys/KeyboardLayer.svelte';
	import ShortcutSheet from '../keys/ShortcutSheet.svelte';
	import { setKeymap, type Keymap } from '../keys/keymap.svelte.js';
	import CommandPalette from './CommandPalette.svelte';
	import { setPalette, type PaletteController } from './controller.svelte.js';

	let { keymap, palette }: { keymap: Keymap; palette: PaletteController } = $props();
	// svelte-ignore state_referenced_locally
	setKeymap(keymap);
	// svelte-ignore state_referenced_locally
	setPalette(palette);

	let sheet = $state(false);
</script>

<KeyboardLayer onpalette={() => palette.toggle()} onsheet={() => (sheet = true)} />
<CommandPalette />
<ShortcutSheet bind:open={sheet} />
