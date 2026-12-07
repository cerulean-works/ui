<script lang="ts">
	import { Button, Spark } from '@cerulean-works/ui';

	const curve = (n: number) =>
		Array.from({ length: n }, (_, i) => 0.62 + 2.1 * Math.exp(-i / 14) + 0.04 * Math.sin(i * 1.9));
	let take = $state(0);
	let polled = $state(curve(40));
</script>

<div class="grid gap-4 sm:grid-cols-2">
	<div class="grid gap-2 rounded-lg border bg-card p-3">
		<div class="flex items-center justify-between">
			<span class="text-subtle">draw="in", live</span>
			<Button size="sm" variant="outline" onclick={() => take++}>Replay</Button>
		</div>
		{#key take}
			<Spark values={curve(60)} draw="in" live class="h-16">
				{#snippet end()}<span class="font-medium tabular-nums">0.640</span>{/snippet}
			</Spark>
		{/key}
	</div>
	<div class="grid gap-2 rounded-lg border bg-card p-3">
		<div class="flex items-center justify-between">
			<span class="text-subtle">draw="new"</span>
			<Button size="sm" variant="outline" onclick={() => (polled = curve(polled.length + 6))}>
				Poll
			</Button>
		</div>
		<Spark values={polled} draw="new" class="h-16" />
	</div>
</div>
