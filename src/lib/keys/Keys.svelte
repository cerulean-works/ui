<script lang="ts" module>
	export interface KeysProps {
		/**
		 * Space-separated keys, `then` between the steps of a sequence: `'⌘ K'`, `'G then R'`.
		 * Two bare letters (`'G R'`) read as a sequence too.
		 */
		keys: string;
		/** `sm` in hints and list rows (default), `md` in the shortcut sheet. */
		size?: 'sm' | 'md';
		class?: string;
	}

	/** The caps and `then`s a key string draws. */
	export function keySteps(keys: string): string[] {
		const ks = keys.trim().split(/\s+/).filter(Boolean);
		if (!ks.includes('then') && ks.length === 2 && ks.every((k) => /^[A-Z,]$/.test(k)))
			return [ks[0], 'then', ks[1]];
		return ks;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { onMac } from './chords.js';
	import { words } from '../words/index.js';
	let { keys, size = 'sm', class: className }: KeysProps = $props();

	// ⌘ and ⌃ are Ctrl off a Mac, as the keys themselves are (`matchesChord`). Read after
	// mounting, so the server's ⌘ and the first client render agree.
	let mac = $state(true);
	onMount(() => (mac = onMac()));
	const steps = $derived(
		keySteps(keys).map((k) => (!mac && (k === '⌘' || k === '⌃') ? 'Ctrl' : k))
	);
</script>

<!--
	@component
	Keys to press, as keycaps. Hints, the shortcut sheet and the palette all draw keys with it.

	```svelte
	<Keys keys="⌘ K" />
	<Keys keys="G then R" size="md" />
	```
-->
<span class={['inline-flex flex-none items-center gap-1', className]}>
	{#each steps as k, i (i)}
		{#if k === 'then'}
			<span class="text-micro text-muted-foreground">{words().then}</span>
		{:else}
			<kbd
				class={[
					'grid place-items-center border border-foreground/12 bg-foreground/4 px-1 font-sans text-micro leading-none text-muted-foreground',
					size === 'sm' ? 'h-4 min-w-4 rounded-xs' : 'h-5 min-w-5 rounded-sm'
				]}
			>
				{k}
			</kbd>
		{/if}
	{/each}
</span>
