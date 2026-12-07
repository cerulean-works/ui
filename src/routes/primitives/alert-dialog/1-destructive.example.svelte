<script lang="ts">
	import { AlertDialog } from '@cerulean-works/ui';

	let open = $state(false);
	let deleting = $state(false);

	function remove() {
		deleting = true;
		setTimeout(() => {
			deleting = false;
			open = false;
		}, 1200);
	}
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Trigger variant="destructive" icon="trash">Delete run</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Delete sweep-17-lr3e-4?</AlertDialog.Title>
			<AlertDialog.Description>Its 12 checkpoints are deleted too.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive" pending={deleting} onclick={remove}>
				Delete
			</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
