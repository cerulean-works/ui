<script lang="ts" module>
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';

	export type DialogCloseProps = DialogPrimitive.CloseProps &
		Pick<ButtonProps, 'variant' | 'size' | 'icon'>;
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';

	let {
		ref = $bindable(null),
		variant,
		size,
		icon,
		class: className,
		child,
		children,
		...rest
	}: DialogCloseProps = $props();
</script>

<!--
	@component
	Closes its dialog or sheet. Drawn as a `Button` (default `outline`), so a footer's Cancel is
	one line; pass a `child` snippet to make something else close it.

	```svelte
	<Dialog.Footer>
		<Dialog.Close>Cancel</Dialog.Close>
		<Button variant="primary" type="submit">Create</Button>
	</Dialog.Footer>
	```
-->
{#if child}
	<DialogPrimitive.Close bind:ref {child} class={className} {...rest} />
{:else}
	<DialogPrimitive.Close bind:ref {...rest}>
		{#snippet child({ props })}
			<Button {...props} {variant} {size} {icon} class={className}>{@render children?.()}</Button>
		{/snippet}
	</DialogPrimitive.Close>
{/if}
