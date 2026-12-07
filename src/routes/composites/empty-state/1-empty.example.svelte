<script lang="ts">
	import { Button, EmptyState } from '@cerulean-works/ui';
</script>

<EmptyState
	icon="flask-conical"
	title="No runs yet"
	description="Runs appear here once they start."
>
	{#snippet actions()}
		<Button variant="primary" icon="plus">New run</Button>
	{/snippet}
</EmptyState>
