<script lang="ts">
	import { Button, ConfirmDialog, toast } from '@cerulean-works/ui';

	let open = $state(false);

	/** Stands in for the app's API call. */
	const deleteRun = () =>
		new Promise<void>((resolve) => setTimeout(resolve, 1200)).then(() =>
			toast.success('Deleted sweep-17-lr3e-4')
		);
</script>

<Button variant="destructive" icon="trash" onclick={() => (open = true)}>Delete run</Button>
<ConfirmDialog
	bind:open
	title="Delete sweep-17-lr3e-4?"
	description="Its 12 checkpoints are deleted too."
	confirmLabel="Delete"
	danger
	onconfirm={deleteRun}
/>
