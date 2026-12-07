<script lang="ts">
	import { Bar } from '@cerulean-works/ui';
</script>

<div class="grid w-64 gap-2 rounded-lg border bg-card p-3">
	<div class="flex items-baseline justify-between">
		<span class="text-subtle">Budget, December</span>
		<span class="font-medium tabular-nums">62%</span>
	</div>
	<Bar value={0.62} label="Budget spent, December" />
</div>
