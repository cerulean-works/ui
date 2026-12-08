<script lang="ts">
	import { Stack, StateMark } from '@cerulean-works/ui';

	const cards = [
		{
			id: 'queue',
			title: 'Queue',
			lines: ['standing: 14 lanes writing', 'mix-b: waits for 8 GPUs']
		},
		{
			id: 'run',
			title: 'Standing run',
			lines: ['Written: wave 16 of 20', 'Admitted: wave 7 of 20']
		},
		{ id: 'compare', title: 'Comparisons', lines: ['no-writer-3: better', 'zh-10: better'] }
	];
	let at = $state(0);
</script>

<div class="grid w-72 gap-2">
	<Stack items={cards} key={(c) => c.id} bind:at interval={4000} label="Pipelines" class="h-28">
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
	<p class="text-small text-subtle">
		{cards[at].title} is on show. Scroll the stack, or hold the pointer over it to keep a card.
	</p>
</div>
