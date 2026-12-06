<script lang="ts" module>
	import { Popover as PopoverPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';

	export type PopoverTriggerProps = PopoverPrimitive.TriggerProps &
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
	}: PopoverTriggerProps = $props();
</script>

<!--
	@component
	Opens its popover. Drawn as a `Button` and takes its `variant`, `size` and `icon`; pass a
	`child` snippet to make something else the trigger.

	```svelte
	<Popover.Trigger variant="quiet" size="bar" icon="message-square">Note</Popover.Trigger>
	```
-->
{#if child}
	<PopoverPrimitive.Trigger bind:ref {child} class={className} {...rest} />
{:else}
	<PopoverPrimitive.Trigger bind:ref {...rest}>
		{#snippet child({ props })}
			<Button {...props} {variant} {size} {icon} class={className}>{@render children?.()}</Button>
		{/snippet}
	</PopoverPrimitive.Trigger>
{/if}
