<script lang="ts">
	import type { Snippet } from 'svelte';
	import Picker, { type PickerItem, type PickerLevel } from './Picker.svelte';

	let {
		search,
		levels = false,
		inline = true,
		oncreate,
		empty
	}: {
		search?: (text: string, signal: AbortSignal) => Promise<PickerItem[]>;
		levels?: boolean;
		inline?: boolean;
		oncreate?: (text: string) => void;
		empty?: string | Snippet<[string]>;
	} = $props();

	const folder = (name: string, files: string[]): PickerLevel => ({
		label: name,
		items: (text) =>
			files.filter((f) => f.includes(text)).map((f) => ({ value: `${name}/${f}`, label: f }))
	});

	const items: PickerItem[] = $derived(
		levels
			? [
					{
						value: 'ckpt',
						label: 'checkpoints',
						icon: 'folder',
						level: folder('checkpoints', ['step-100', 'step-200'])
					},
					{ value: 'readme', label: 'README.md' }
				]
			: []
	);

	let value = $state<string | null>(null);
</script>

<Picker bind:value label="Owner" {items} {search} minSearch={2} {inline} {oncreate} {empty} />
<output>{value}</output>
