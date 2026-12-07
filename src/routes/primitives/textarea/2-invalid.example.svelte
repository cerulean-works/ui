<script lang="ts">
	import { Textarea } from '@cerulean-works/ui';

	let config = $state('{ "lr": 3e-4, ');
</script>

<div class="grid max-w-sm gap-1.5">
	<Textarea class="font-mono" bind:value={config} aria-invalid="true" />
	<p class="text-small text-destructive">Not valid JSON: unexpected end of input.</p>
</div>
