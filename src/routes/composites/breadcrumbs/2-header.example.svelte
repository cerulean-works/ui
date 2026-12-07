<script lang="ts">
	import { Button, PageHeader } from '@cerulean-works/ui';
</script>

<div class="overflow-hidden rounded-lg border">
	<PageHeader title="Members" breadcrumbs={[{ label: 'llama-3-8b-sft', href: '#' }]}>
		{#snippet actions()}
			<Button variant="quiet" size="bar" icon="user-plus">Invite</Button>
		{/snippet}
	</PageHeader>
</div>
