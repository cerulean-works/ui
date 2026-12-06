<script lang="ts">
	import Label from '../label/Label.svelte';
	import Switch from '../switch/Switch.svelte';
	import Checkbox from './Checkbox.svelte';

	let archived = $state(false);
	let notify = $state(true);
</script>

<Label><Checkbox bind:checked={archived} /> Show archived</Label>
<Label><Switch bind:checked={notify} /> Notify</Label>
<output>archived={archived} notify={notify}</output>
