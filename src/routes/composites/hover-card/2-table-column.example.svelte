<script lang="ts">
	import { Breakdown, cards, duration, num } from '@cerulean-works/ui';

	const runs = [
		{
			id: 'sweep-17',
			gpu: [
				{ label: 'Training', value: 92 },
				{ label: 'Eval', value: 14 },
				{ label: 'Queued', value: 6 }
			]
		},
		{
			id: 'sweep-18',
			gpu: [
				{ label: 'Training', value: 40 },
				{ label: 'Eval', value: 22 }
			]
		},
		{
			id: 'distill-3',
			gpu: [
				{ label: 'Training', value: 210 },
				{ label: 'Eval', value: 31 },
				{ label: 'Queued', value: 2 }
			]
		},
		{ id: 'probe-9', gpu: [{ label: 'Eval', value: 8 }] }
	];
	const byId = Object.fromEntries(runs.map((r) => [r.id, r]));
	const hours = (id: string) => byId[id].gpu.reduce((sum, p) => sum + p.value, 0);
</script>

{#snippet gpuHours(id: string)}
	<Breakdown title="GPU hours, {id}" parts={byId[id].gpu} unit="GPU h" format={num} />
{/snippet}

<table class="w-full max-w-md text-body tabular-nums">
	<thead class="text-small text-muted-foreground">
		<tr class="h-8 border-b border-divider text-left">
			<th class="font-normal">Run</th>
			<th class="text-right font-normal">GPU hours</th>
			<th class="text-right font-normal">Wall time</th>
		</tr>
	</thead>
	<tbody {@attach cards(gpuHours, { summary: (id) => `${num(hours(id))} GPU hours, by stage` })}>
		{#each runs as run (run.id)}
			<tr class="h-9 border-b border-divider">
				<td>{run.id}</td>
				<td class="text-right">
					<span data-card={run.id} class="rounded-xs px-1 hover:bg-muted">
						{num(hours(run.id))}
					</span>
				</td>
				<td class="text-right text-muted-foreground">{duration(hours(run.id) * 640)}</td>
			</tr>
		{/each}
	</tbody>
</table>
