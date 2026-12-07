<script lang="ts" module>
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import type { WithoutChild, WithoutChildrenOrChild } from '../utils/index.js';

	export type AlertDialogContentProps = WithoutChild<AlertDialogPrimitive.ContentProps> & {
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<AlertDialogPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import DialogOverlay from '../dialog/DialogOverlay.svelte';
	import { dialogContentClass } from '../dialog/DialogContent.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		portalProps,
		onOpenAutoFocus,
		...rest
	}: AlertDialogContentProps = $props();

	// Cancel takes focus on open, unless the caller's own handler moved it elsewhere.
	function focusCancel(event: Event) {
		onOpenAutoFocus?.(event);
		if (event.defaultPrevented) return;
		event.preventDefault();
		ref?.querySelector<HTMLElement>('[data-alert-dialog-cancel]')?.focus();
	}
</script>

<!--
	@component
	A dialog that needs an answer: no close button, and a click outside does nothing. Esc
	cancels. Focus starts on Cancel, so Enter never confirms by accident.

	```svelte
	<AlertDialog.Root bind:open>
		<AlertDialog.Trigger variant="destructive" icon="trash">Delete</AlertDialog.Trigger>
		<AlertDialog.Content>
			<AlertDialog.Header>
				<AlertDialog.Title>Delete run sweep-17?</AlertDialog.Title>
				<AlertDialog.Description>Its 12 checkpoints go too.</AlertDialog.Description>
			</AlertDialog.Header>
			<AlertDialog.Footer>
				<AlertDialog.Cancel>Cancel</AlertDialog.Cancel>
				<AlertDialog.Action variant="destructive" pending={deleting} onclick={remove}>
					Delete
				</AlertDialog.Action>
			</AlertDialog.Footer>
		</AlertDialog.Content>
	</AlertDialog.Root>
	```
-->
<AlertDialogPrimitive.Portal {...portalProps}>
	<DialogOverlay />
	<AlertDialogPrimitive.Content
		bind:ref
		data-slot="alert-dialog-content"
		class={cn(dialogContentClass, className)}
		onOpenAutoFocus={focusCancel}
		{...rest}
	/>
</AlertDialogPrimitive.Portal>
