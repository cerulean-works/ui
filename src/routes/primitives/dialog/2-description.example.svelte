<script lang="ts">
	import { Button, Dialog } from '@cerulean-works/ui';

	let open = $state(false);
</script>

<Dialog.Root bind:open>
	<Dialog.Trigger variant="primary" icon="key-round">New API key</Dialog.Trigger>
	<Dialog.Content class="max-w-md">
		<Dialog.Header>
			<Dialog.Title>API key created</Dialog.Title>
			<Dialog.Description>Copy it now: it won't be shown again.</Dialog.Description>
		</Dialog.Header>
		<code class="rounded-md bg-muted px-2.5 py-1.5 font-mono text-small">flk_live_8f2c…a91d</code>
		<Dialog.Footer>
			<Button variant="primary" onclick={() => (open = false)}>Done</Button>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
