<script lang="ts">
	import { Label, Textarea } from '@cerulean-works/ui';

	let notes = $state('');
</script>

<div class="grid max-w-sm gap-1.5">
	<Label for="textarea-notes">Notes</Label>
	<Textarea id="textarea-notes" bind:value={notes} placeholder="What changed in this run" />
</div>
