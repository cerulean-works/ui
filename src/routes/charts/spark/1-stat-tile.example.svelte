<script lang="ts">
	import { Spark } from '@cerulean-works/ui';

	// run-0412's train loss, one value per 500 steps.
	const loss = Array.from(
		{ length: 80 },
		(_, i) => 0.62 + 2.1 * Math.exp(-i / 14) + 0.04 * Math.sin(i * 1.9)
	);
</script>

<div class="grid w-64 gap-2 rounded-lg border bg-card p-3">
	<div class="flex items-baseline justify-between">
		<span class="text-subtle">Train loss</span>
		<span class="font-medium tabular-nums">{loss.at(-1)?.toFixed(3)}</span>
	</div>
	<Spark values={loss} label="Train loss, run-0412, last 40k steps" />
</div>
