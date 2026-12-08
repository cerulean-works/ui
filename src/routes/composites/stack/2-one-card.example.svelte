<script lang="ts">
	import { Stack } from '@cerulean-works/ui';

	const cards = [{ id: 'run', text: 'One card alone is a plain box: no marks, nothing switches.' }];
</script>

<Stack items={cards} key={(c) => c.id} class="h-20 w-72">
	{#snippet card(c)}
		<p class="h-full rounded-lg border bg-card p-3 text-body">{c.text}</p>
	{/snippet}
</Stack>
