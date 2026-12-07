<script lang="ts">
	import { Button, Spark, Swap } from '@cerulean-works/ui';

	const curves: Record<string, number[]> = {
		'train/loss': Array.from({ length: 60 }, (_, i) => 0.6 + 2 * Math.exp(-i / 12)),
		'eval/accuracy': Array.from({ length: 60 }, (_, i) => 0.9 - 0.5 * Math.exp(-i / 18)),
		lr: Array.from({ length: 60 }, (_, i) => Math.min(1, i / 10) * Math.cos(i / 40))
	};
	const names = Object.keys(curves);
	let at = $state(0);
	const metric = $derived(names[at % names.length]);
</script>

<div class="grid w-72 gap-2">
	<Button onclick={() => at++}>Next curve</Button>
	<Swap key={metric} class="h-24 rounded-lg border bg-card p-3">
		<span class="text-small text-subtle">{metric}</span>
		<Spark values={curves[metric]} draw="in" class="mt-2 flex-1" />
	</Swap>
</div>
