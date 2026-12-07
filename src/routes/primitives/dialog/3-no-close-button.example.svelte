<script lang="ts">
	import { Dialog } from '@cerulean-works/ui';
</script>

<Dialog.Root>
	<Dialog.Trigger variant="quiet" size="bar" icon="info">Run details</Dialog.Trigger>
	<Dialog.Content showCloseButton={false}>
		<Dialog.Header>
			<Dialog.Title>sweep-17-lr3e-4</Dialog.Title>
		</Dialog.Header>
		<dl class="grid grid-cols-[8rem_1fr] gap-y-1.5 text-body">
			<dt class="text-muted-foreground">Started</dt>
			<dd>Dec 6, 14:02</dd>
			<dt class="text-muted-foreground">Nodes</dt>
			<dd>4 × H100</dd>
		</dl>
		<Dialog.Footer>
			<Dialog.Close>Close</Dialog.Close>
		</Dialog.Footer>
	</Dialog.Content>
</Dialog.Root>
