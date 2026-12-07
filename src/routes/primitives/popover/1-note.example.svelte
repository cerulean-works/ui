<script lang="ts">
	import { Button, Popover, Textarea } from '@cerulean-works/ui';

	let open = $state(false);
	let note = $state('');
</script>

<Popover.Root bind:open>
	<Popover.Trigger variant="quiet" size="bar" icon="message-square">Note</Popover.Trigger>
	<Popover.Content align="start">
		<Textarea bind:value={note} placeholder="Why this warning is safe to ignore" />
		<div class="flex justify-end gap-2">
			<Popover.Close>
				{#snippet child({ props })}
					<Button {...props} size="sm">Cancel</Button>
				{/snippet}
			</Popover.Close>
			<Button variant="primary" size="sm" onclick={() => (open = false)}>Add note</Button>
		</div>
	</Popover.Content>
</Popover.Root>
