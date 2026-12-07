<script lang="ts">
	import { Meter } from '@cerulean-works/ui';

	// GPUs in use across nchc-gpu-01..32, hourly.
	const history = [
		144, 152, 170, 188, 196, 204, 201, 214, 226, 231, 229, 222, 240, 244, 236, 221, 213
	];
</script>

<div class="w-64 rounded-lg border bg-card p-3">
	<Meter label="GPUs" value={213} max={256} values={history} />
</div>
