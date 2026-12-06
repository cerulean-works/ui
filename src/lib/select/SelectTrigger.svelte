<script lang="ts" module>
	import { Select as SelectPrimitive } from 'bits-ui';
	import type { WithoutChild } from '../utils/index.js';

	export type SelectTriggerProps = WithoutChild<SelectPrimitive.TriggerProps> & {
		/** `outline` (default) in forms; `quiet` in a toolbar. */
		variant?: 'outline' | 'quiet';
		/** As Button's: `md` 32px (default), `sm` 28px with small text, `bar` 28px for toolbars. */
		size?: 'sm' | 'md' | 'bar';
		/** Shown until a value is chosen. */
		placeholder?: string;
	};
</script>

<script lang="ts">
	import { buttonVariants } from '../button/Button.svelte';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		variant = 'outline',
		size = 'md',
		placeholder,
		class: className,
		children,
		...rest
	}: SelectTriggerProps = $props();
</script>

<!--
	@component
	The closed select, sized like a Button. It shows the chosen item's label, or `placeholder`;
	pass children to draw the value yourself.

	```svelte
	<Select.Trigger placeholder="Partition" class="w-44" />
	<Select.Trigger variant="quiet" size="bar" />
	```
-->
<SelectPrimitive.Trigger
	bind:ref
	data-slot="select-trigger"
	class={cn(
		buttonVariants({ variant, size }),
		'justify-between font-normal data-placeholder:text-faint',
		variant === 'outline' && 'text-foreground',
		className
	)}
	{...rest}
>
	{#if children}
		{@render children()}
	{:else}
		<SelectPrimitive.Value {placeholder} class="truncate" />
	{/if}
	<Icon name="chevron-down" size="sm" class="-mr-0.5 text-muted-foreground" />
</SelectPrimitive.Trigger>
