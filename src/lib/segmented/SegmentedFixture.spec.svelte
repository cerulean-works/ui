<script lang="ts">
	import Segmented from './Segmented.svelte';

	let range = $state('7d');
</script>

<Segmented
	bind:value={range}
	label="Range"
	options={[
		{ value: '24h', label: '24h' },
		{ value: '7d', label: '7d' },
		{ value: '30d', label: '30d' }
	]}
/>
<output>{range}</output>
