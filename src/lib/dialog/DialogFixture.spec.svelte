<script lang="ts">
	import * as Dialog from './index.js';
</script>

<Dialog.Root>
	<Dialog.Trigger>Rename run</Dialog.Trigger>
	<Dialog.Content>
		<Dialog.Header><Dialog.Title>Rename run</Dialog.Title></Dialog.Header>
		<input aria-label="Name" />
		<Dialog.Footer><Dialog.Close>Cancel</Dialog.Close></Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
