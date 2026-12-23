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
	import Icon from '../icon/Icon.svelte';
	import { searchScore } from '../palette/search.js';
	import Keys from './Keys.svelte';
	import { getKeymap } from './keymap.svelte.js';
	import { words } from '../words/index.js';

	let { open = $bindable(false), keymap: given }: ShortcutSheetProps = $props();
	// Read once: the sheet lists one keymap for its life.
	// svelte-ignore state_referenced_locally
	const keymap = given ?? getKeymap();

	let filter = $state('');
	let field = $state<HTMLInputElement | null>(null);
	let sheetBox = $state<HTMLElement | null>(null);
	$effect(() => {
		if (!open) filter = '';
	});

	/** A short list is read at a glance: the filter shows only from this many shortcuts. */
	const FILTER_FROM = 12;
	const total = $derived(keymap.groups().reduce((n, group) => n + group.items.length, 0));

	/** The groups, each with only the shortcuts the filter finds (by name, group or keys). */
	const shown = $derived(
		keymap
			.groups()
			.map((group) => ({
				...group,
				items: group.items.filter(
					(item) => searchScore(filter, item.label, [group.name, item.keys]) > 0
				)
			}))
			.filter((group) => group.items.length)
	);
</script>

<!--
	@component
	The `?` sheet: every shortcut in the keymap, under its group, with its keys, and a field that
	filters them as you type. The list scrolls under a fixed title. A page's own shortcuts show
	while the page does.

	```svelte
	<KeyboardLayer onpalette={() => palette.toggle()} onsheet={() => (sheet = true)} />
	<ShortcutSheet bind:open={sheet} />
	```
-->
<Dialog.Root bind:open>
	<!-- Focus on the filter: typing narrows the list at once. Without one, on the sheet itself,
		not its Close button (whose ring and hint would greet every opening); Escape still closes. -->
	<Dialog.Content
		bind:ref={sheetBox}
		tabindex={-1}
		class="flex max-h-[80vh] max-w-md flex-col gap-0 overflow-hidden p-0 outline-none"
		onOpenAutoFocus={(e) => {
			e.preventDefault();
			(field ?? sheetBox)?.focus();
		}}
	>
		<Dialog.Title class="px-5 pt-4 pb-2">{words().keyboardShortcuts}</Dialog.Title>
		{#if total >= FILTER_FROM}
			<label class="mx-5 mb-3 flex h-8 items-center gap-2 rounded-md border border-border px-2">
				<Icon name="search" size="sm" class="text-muted-foreground" />
				<input
					bind:this={field}
					bind:value={filter}
					class="min-w-0 flex-1 bg-transparent text-body outline-none placeholder:text-faint"
					placeholder={words().filterShortcuts}
					aria-label={words().filterShortcuts}
					autocomplete="off"
					spellcheck="false"
				/>
			</label>
		{/if}
		<div class="grid min-h-0 gap-4 overflow-y-auto border-t border-divider px-5 pt-3 pb-5">
			{#if !shown.length}
				<p class="py-4 text-center text-body text-muted-foreground">{words().noShortcut}</p>
			{/if}
			{#each shown as group (group.name)}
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
