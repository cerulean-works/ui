<script lang="ts">
	import { Button, ConfirmDialog } from '@cerulean-works/ui';

	let open = $state(false);
</script>

<Button variant="destructive" icon="trash" onclick={() => (open = true)}>Delete project</Button>
<ConfirmDialog
	bind:open
	title="Delete project llama-3-8b-sft?"
	description="Its 214 runs and every checkpoint go with it."
	confirmLabel="Delete project"
	confirmText="llama-3-8b-sft"
	danger
	onconfirm={() => new Promise((resolve) => setTimeout(resolve, 1000))}
/>
