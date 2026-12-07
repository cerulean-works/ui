<script lang="ts">
	import { Meter } from '@cerulean-works/ui';
</script>

<div class="grid w-64 gap-4 rounded-lg border bg-card p-3">
	<Meter label="Pending" value={58} max={64} unit="nodes" state="preempting" />
	<Meter label="Failed" value={9} max={64} unit="crawls" state="failed" />
	<Meter label="Queued" value={42} unit="jobs" />
</div>
