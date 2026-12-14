<script lang="ts">
	import { Stack, StateMark } from '@cerulean-works/ui';

	const cards = [
		{
			id: 'writers',
			title: 'Writers',
			lines: ['Gemma 4 26B: 32.4k tok/s', 'gpt-oss-120b: 55.6k tok/s']
		},
		{
			id: 'queue',
			title: 'Queue',
			lines: ['standing: 10 lanes writing', 'mix-b: waits for 8 GPUs']
		}
	];
</script>

<Stack
	items={cards}
	key={(c) => c.id}
	axis="x"
	interval={4000}
	label="Writers and queue"
	class="h-28 w-72"
>
	{#snippet card(c)}
		<div class="flex h-full flex-col gap-2 rounded-lg border bg-card p-3">
			<span class="text-small text-subtle">{c.title}</span>
			{#each c.lines as line (line)}
				<span class="flex items-center gap-2 text-body">
					<StateMark state="running" dot />{line}
				</span>
			{/each}
		</div>
	{/snippet}
</Stack>
