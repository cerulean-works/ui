<script lang="ts" module>
	import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';
	import type { WithoutChild } from '../utils/index.js';

	export type AlertDialogCancelProps = WithoutChild<AlertDialogPrimitive.CancelProps> &
		Pick<ButtonProps, 'variant' | 'size' | 'icon'>;
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';

	let {
		ref = $bindable(null),
		variant = 'outline',
		size,
		icon,
		class: className,
		children,
		...rest
	}: AlertDialogCancelProps = $props();
</script>

<!--
	@component
	Closes the alert dialog without acting (default `outline`). It takes focus when the dialog
	opens.

	```svelte
	<AlertDialog.Cancel>Keep run</AlertDialog.Cancel>
	```
-->
<AlertDialogPrimitive.Cancel bind:ref {...rest}>
	{#snippet child({ props })}
		<Button {...props} {variant} {size} {icon} class={className}>
			{@render children?.()}
		</Button>
	{/snippet}
</AlertDialogPrimitive.Cancel>
