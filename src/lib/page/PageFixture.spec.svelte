<script lang="ts">
	import Button from '../button/Button.svelte';
	import Page from './Page.svelte';
	import type { PageWidth } from './PageHeader.svelte';

	let { width }: { width: PageWidth } = $props();
</script>

<div class="flex h-[600px] w-[1600px] flex-col">
	<Page title="Members" {width}>
		{#snippet actions()}
			<Button data-testid="action" variant="quiet" size="bar">Invite</Button>
		{/snippet}
		{#snippet toolbar()}
			<Button data-testid="tool" variant="quiet" size="bar">All</Button>
		{/snippet}
		<div data-testid="content">Owners</div>
	</Page>
</div>
