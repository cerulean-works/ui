<script lang="ts" module>
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';
	import type { WithoutChild } from '../utils/index.js';

	export type AlertDialogActionProps = WithoutChild<AlertDialogPrimitive.ActionProps> &
		Pick<ButtonProps, 'variant' | 'size' | 'icon' | 'pending'>;
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';

	let {
		ref = $bindable(null),
		variant = 'primary',
		size,
		icon,
		pending,
		class: className,
		children,
		...rest
	}: AlertDialogActionProps = $props();
</script>

<!--
	@component
	The confirming button (default `primary`; `destructive` for a delete). It does not close the
	dialog: the handler does, once the action has worked, showing `pending` meanwhile.

	```svelte
	<AlertDialog.Action variant="destructive" pending={deleting} onclick={remove}>
		Delete
	</AlertDialog.Action>
	```
-->
<AlertDialogPrimitive.Action bind:ref {...rest}>
	{#snippet child({ props })}
		<Button {...props} {variant} {size} {icon} {pending} class={className}>
			{@render children?.()}
		</Button>
	{/snippet}
</AlertDialogPrimitive.Action>
