<script lang="ts">
	import { Button, EmptyState } from '@cerulean-works/ui';
</script>

<!-- Where a filtered list would be: one line, the way out beside it. -->
<div class="rounded-lg border">
	<EmptyState compact title="No runs match these filters">
		{#snippet actions()}<Button variant="quiet" size="sm">Clear filters</Button>{/snippet}
	</EmptyState>
</div>
