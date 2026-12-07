<script lang="ts">
	import { Spark } from '@cerulean-works/ui';

	// GPUs in use on the cluster, out of 256; the exporter was down for an hour (nulls).
	const gpus = [
		188,
		196,
		204,
		201,
		214,
		226,
		231,
		229,
		null,
		null,
		null,
		240,
		244,
		236,
		221,
		213,
		219,
		230,
		238,
		241,
		252,
		249,
		247,
		233
	];
</script>

<div class="grid w-64 gap-2 rounded-lg border bg-card p-3">
	<div class="flex items-baseline justify-between">
		<span class="text-subtle">GPUs in use</span>
		<span class="font-medium tabular-nums">233 <span class="text-faint">of 256</span></span>
	</div>
	<Spark values={gpus} min={0} max={256} label="GPUs in use, last 24 hours" class="h-11" />
</div>
