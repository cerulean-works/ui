<script lang="ts" module>
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';

	export type DialogTriggerProps = DialogPrimitive.TriggerProps &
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
	}: DialogTriggerProps = $props();
</script>

<!--
	@component
	Opens its dialog (or sheet, or alert dialog). Drawn as a `Button` and takes its `variant`,
	`size` and `icon`; pass a `child` snippet to make something else the trigger.

	```svelte
	<Dialog.Trigger variant="primary" icon="plus">New project</Dialog.Trigger>
	```
-->
{#if child}
	<DialogPrimitive.Trigger bind:ref {child} class={className} {...rest} />
{:else}
	<DialogPrimitive.Trigger bind:ref {...rest}>
		{#snippet child({ props })}
			<Button {...props} {variant} {size} {icon} class={className}>{@render children?.()}</Button>
		{/snippet}
	</DialogPrimitive.Trigger>
{/if}
