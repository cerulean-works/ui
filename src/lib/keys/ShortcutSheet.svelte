<script lang="ts" module>
	import type { Keymap } from './keymap.svelte.js';

	export interface ShortcutSheetProps {
		/** Shown. Bindable: `?` opens it through `KeyboardLayer`'s `onsheet`. */
		open?: boolean;
		/** The keymap to list; default the one `setKeymap` set. */
		keymap?: Keymap;
	}
</script>

<script lang="ts">
	import * as Dialog from '../dialog/index.js';
	import Keys from './Keys.svelte';
	import { getKeymap } from './keymap.svelte.js';

	let { open = $bindable(false), keymap: given }: ShortcutSheetProps = $props();
	// Read once: the sheet lists one keymap for its life.
	// svelte-ignore state_referenced_locally
	const keymap = given ?? getKeymap();

	let panel = $state<HTMLElement | null>(null);
</script>

<!--
	@component
	The `?` sheet: every shortcut in the keymap, under its group, with its keys. A page's own
	shortcuts show while the page does.

	```svelte
	<KeyboardLayer onpalette={() => palette.toggle()} onsheet={() => (sheet = true)} />
	<ShortcutSheet bind:open={sheet} />
	```
-->
<Dialog.Root bind:open>
	<!-- Focus on the sheet itself, not its close button: nothing in it is to be pressed. -->
	<Dialog.Content
		bind:ref={panel}
		class="max-h-[80vh] max-w-md gap-0 overflow-y-auto p-0"
		onOpenAutoFocus={(e) => (e.preventDefault(), panel?.focus())}
	>
		<Dialog.Title class="px-5 pt-4 pb-3">Keyboard shortcuts</Dialog.Title>
		<div class="grid gap-4 px-5 pb-5">
			{#each keymap.groups() as group (group.name)}
				<section>
					<h3 class="pb-1 text-small font-medium text-muted-foreground">{group.name}</h3>
					<dl class="grid grid-cols-[1fr_auto] items-center gap-x-4 text-body">
						{#each group.items as item (item.id)}
							<dt class="flex h-7 items-center">{item.label}</dt>
							<dd class="flex justify-end"><Keys keys={item.keys} size="md" /></dd>
						{/each}
					</dl>
				</section>
			{/each}
		</div>
	</Dialog.Content>
</Dialog.Root>
