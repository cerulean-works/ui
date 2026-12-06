<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { ButtonProps } from '../button/Button.svelte';

	export type DropdownMenuTriggerProps = DropdownMenuPrimitive.TriggerProps &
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
	}: DropdownMenuTriggerProps = $props();
</script>

<!--
	@component
	Opens its menu. Drawn as a `Button` and takes its `variant`, `size` and `icon`; pass a
	`child` snippet to make something else the trigger.

	```svelte
	<DropdownMenu.Trigger variant="quiet" size="icon-sm" icon="ellipsis" aria-label="Run actions" />
	```
-->
{#if child}
	<DropdownMenuPrimitive.Trigger bind:ref {child} class={className} {...rest} />
{:else}
	<DropdownMenuPrimitive.Trigger bind:ref {...rest}>
		{#snippet child({ props })}
			<Button {...props} {variant} {size} {icon} class={className}>{@render children?.()}</Button>
		{/snippet}
	</DropdownMenuPrimitive.Trigger>
{/if}
