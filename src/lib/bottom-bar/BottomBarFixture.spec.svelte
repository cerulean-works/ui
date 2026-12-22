<script lang="ts">
	import KeyboardLayer from '../keys/KeyboardLayer.svelte';
	import { setKeymap, type Keymap } from '../keys/keymap.svelte.js';
	import { setPalette, type PaletteController } from '../palette/controller.svelte.js';
	import BottomBar from './BottomBar.svelte';

	let { keymap, palette, path }: { keymap: Keymap; palette: PaletteController; path: string } =
		$props();
	// Set once, as a root layout does.
	// svelte-ignore state_referenced_locally
	setKeymap(keymap);
	// svelte-ignore state_referenced_locally
	setPalette(palette);
</script>

<KeyboardLayer {keymap} onpalette={() => palette.toggle()} />
<button type="button" data-testid="page-button">On the page</button>
<p data-testid="page-text">The page</p>
<BottomBar {path}>
	{#snippet status()}<span data-testid="status">3 running</span>{/snippet}
	{#snippet actions()}<button type="button" aria-label="Theme">T</button>{/snippet}
</BottomBar>
