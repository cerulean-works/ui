<script lang="ts">
	import { Input, Label } from '@cerulean-works/ui';

	let name = $state('');
</script>

<div class="grid max-w-xs gap-1.5">
	<Label for="input-name">Project name</Label>
	<Input id="input-name" bind:value={name} placeholder="llama-3-8b-sft" />
</div>
