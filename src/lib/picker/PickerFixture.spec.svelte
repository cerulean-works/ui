<script lang="ts">
	import Picker, { type PickerItem } from './Picker.svelte';

	let {
		multiple = false,
		inline = false,
		creates = false,
		start = [
			{ value: 'baseline', label: 'baseline' },
			{ value: 'bf16', label: 'bf16' },
			{ value: 'long-context', label: 'long-context', keywords: ['128k'] },
			{ value: 'sweep', label: 'sweep' }
		]
	}: { multiple?: boolean; inline?: boolean; creates?: boolean; start?: PickerItem[] } = $props();

	// svelte-ignore state_referenced_locally
	let items = $state<PickerItem[]>(start);
	let one = $state<string | null>(null);
	let many = $state<string[]>(['sweep']);
	let created = $state<string[]>([]);
	let open = $state(false);

	function create(text: string) {
		created.push(text);
		items.push({ value: text, label: text });
		if (multiple) many = [...many, text];
		else one = text;
	}
</script>

<button onclick={() => (open = !open)}>From elsewhere</button>
{#if multiple}
	<Picker bind:value={many} bind:open label="Tags" {items} {inline} oncreate={create} />
	<output>{many.join(',')}|{created.join(',')}</output>
{:else}
	<Picker
		bind:value={one}
		bind:open
		label="Tag"
		{items}
		{inline}
		oncreate={creates ? create : undefined}
	/>
	<output>{one}</output>
{/if}
