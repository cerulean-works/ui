<script lang="ts" module>
	import type { Keymap } from './keymap.svelte.js';

	export interface KeyboardLayerProps {
		/** Opens (or closes) the command palette: ⌘ K, anywhere. */
		onpalette?: () => void;
		/** Opens the shortcut sheet: `?`. */
		onsheet?: () => void;
		/** The keymap to answer from; default the one `setKeymap` set. */
		keymap?: Keymap;
	}
</script>

<script lang="ts">
	import { inField, layerOpen } from './dom.js';
	import { getKeymap, type Shortcut } from './keymap.svelte.js';
	import { words } from '../words/index.js';

	let { onpalette, onsheet, keymap: given }: KeyboardLayerProps = $props();
	// Read once: the layer answers one keymap for its life.
	// svelte-ignore state_referenced_locally
	const keymap = given ?? getKeymap();

	// The layer's own keys join the keymap, so the sheet and the palette list them too.
	$effect(() => {
		const shortcuts: Shortcut[] = [];
		if (onpalette)
			shortcuts.push({
				id: 'palette',
				label: words().searchAndRun,
				keys: '⌘ K',
				anywhere: true,
				run: onpalette
			});
		if (onsheet)
			shortcuts.push({
				id: 'shortcuts',
				label: words().keyboardShortcuts,
				keys: '?',
				run: onsheet
			});
		return keymap.register({ shortcuts });
	});

	function onkeydown(event: KeyboardEvent) {
		if (event.isComposing) return;
		keymap.press(event, inField(event.target) || layerOpen());
	}
</script>

<!--
	@component
	The app's keys, with nothing on screen: each shortcut's keys, `G` then a key to go to a place,
	⌘ K for the palette and `?` for the sheet, all read from the keymap. Keys typed into a field,
	or pressed while a dialog or menu is open or focus is in a list box, are left alone (⌘ K still
	answers).
	One in the root layout, under `setKeymap`.

	```svelte
	<KeyboardLayer onpalette={() => palette.toggle()} onsheet={() => (sheet = true)} />
	```
-->
<svelte:window {onkeydown} />
