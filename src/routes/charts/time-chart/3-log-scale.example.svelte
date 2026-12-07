<script lang="ts">
	import { TimeChart } from '@cerulean-works/ui';

	// Learning-rate schedules: linear warmup, then cosine decay over five decades.
	const steps = 20_000;
	const x = Float64Array.from({ length: steps }, (_, i) => i);
	const schedule = (peak: number, warmup: number) =>
		Float64Array.from(x, (i) =>
			i < warmup
				? (peak * (i + 1)) / warmup
				: 1e-7 + peak * 0.5 * (1 + Math.cos((Math.PI * (i - warmup)) / (steps - warmup)))
		);
	const resumed = schedule(1e-4, 500);
	// A run that logged nothing from step 9,000 to 11,000 while it was preempted: a gap.
	resumed.fill(NaN, 9_000, 11_000);

	const series = [
		{ key: 'lr-3e-4', x, y: schedule(3e-4, 2000) },
		{ key: 'lr-1e-4', x, y: resumed },
		{ key: 'lr-3e-5', x, y: schedule(3e-5, 200) }
	];
</script>

<TimeChart label="Learning rate" x="step" {series} y={{ log: true }} class="h-52" />
