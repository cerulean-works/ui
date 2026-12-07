<script lang="ts">
	import { Button, Dialog, Input, Label } from '@cerulean-works/ui';

	let open = $state(false);
	let name = $state('sweep-17-lr3e-4');
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger icon="pencil">Rename run</Dialog.Trigger>
	<Dialog.Content>
		<Dialog.Header>
			<Dialog.Title>Rename run</Dialog.Title>
		</Dialog.Header>
		<div class="grid gap-1.5">
			<Label for="dialog-run-name">Name</Label>
			<Input id="dialog-run-name" bind:value={name} />
		</div>
		<Dialog.Footer>
			<Dialog.Close>Cancel</Dialog.Close>
			<Button variant="primary" onclick={() => (open = false)}>Save</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
