<script lang="ts">
	import { Button, ConfirmDialog } from '@cerulean-works/ui';

	let open = $state(false);

	/** Stands in for an API call the server refuses. */
	const pauseCrawl = () =>
		new Promise((_, reject) =>
			setTimeout(() => reject(new Error('crawl news-tw is already pausing')), 800)
		);
</script>

<Button icon="pause" onclick={() => (open = true)}>Pause crawl</Button>
<ConfirmDialog
	bind:open
	title="Pause crawl news-tw?"
	description="38 sites stop at their next checkpoint."
	confirmLabel="Pause"
	cancelLabel="Keep running"
	onconfirm={pauseCrawl}
/>
