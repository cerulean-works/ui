<script lang="ts">
	import Picker, { type PickerItem } from './Picker.svelte';

	let { multiple = false, inline = false }: { multiple?: boolean; inline?: boolean } = $props();

	let items = $state<PickerItem[]>([
		{ value: 'baseline', label: 'baseline' },
		{ value: 'bf16', label: 'bf16' },
		{ value: 'long-context', label: 'long-context', keywords: ['128k'] },
		{ value: 'sweep', label: 'sweep' }
	]);
	let one = $state<string | null>(null);
	let many = $state<string[]>(['sweep']);
	let created = $state<string[]>([]);

	function create(text: string) {
		created.push(text);
		items.push({ value: text, label: text });
		many = [...many, text];
	}
</script>

{#if multiple}
	<Picker bind:value={many} label="Tags" {items} {inline} oncreate={create} />
	<output>{many.join(',')}|{created.join(',')}</output>
{:else}
	<Picker bind:value={one} label="Tag" {items} {inline} />
	<output>{one}</output>
{/if}
