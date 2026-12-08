<script lang="ts">
	import { Button, collapse } from '@cerulean-works/ui';

	let shown = $state(true);
</script>

<div class="grid w-72 gap-2">
	<Button onclick={() => (shown = !shown)}>{shown ? 'Dismiss' : 'Show'} the notice</Button>
	{#if shown}
		<p class="rounded-lg bg-muted px-3 py-2 text-body" transition:collapse>
			run-0412 finished 3m ago
		</p>
	{/if}
	<p class="text-small text-subtle">The line under it follows the notice's space.</p>
</div>
