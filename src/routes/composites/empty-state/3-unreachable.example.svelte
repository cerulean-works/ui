<script lang="ts">
	import { Button, EmptyState } from '@cerulean-works/ui';
</script>

<EmptyState
	icon="unplug"
	tone="error"
	title="The master is unreachable"
	description="This page fills in again once it answers."
>
	<p class="text-center font-mono text-small text-muted-foreground">http://10.0.4.12:8700</p>
	{#snippet actions()}
		<Button size="sm" icon="refresh-cw">Retry</Button>
	{/snippet}
</EmptyState>
