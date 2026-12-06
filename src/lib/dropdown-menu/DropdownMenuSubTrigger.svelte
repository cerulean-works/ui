<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { IconName } from '../icon/icons.js';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuSubTriggerProps =
		WithoutChildrenOrChild<DropdownMenuPrimitive.SubTriggerProps> & {
			children?: Snippet;
			/** A leading icon. */
			icon?: IconName;
			/** Indents the text to line up with items that have an icon. */
			inset?: boolean;
		};
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { menuItem } from './styles.js';

	let {
		ref = $bindable(null),
		class: className,
		icon,
		inset = false,
		children,
		...rest
	}: DropdownMenuSubTriggerProps = $props();
</script>

<!--
	@component
	The row that opens a submenu, on hover, click or ArrowRight; it stays filled while it is open.

	```svelte
	<DropdownMenu.SubTrigger icon="folder-input">Move to</DropdownMenu.SubTrigger>
	```
-->
<DropdownMenuPrimitive.SubTrigger
	bind:ref
	data-slot="dropdown-menu-sub-trigger"
	data-inset={inset || undefined}
	class={cn(menuItem, 'data-[state=open]:bg-foreground/7', className)}
	{...rest}
>
	{#if icon}
		<Icon name={icon} size="sm" class="text-muted-foreground" />
	{/if}
	<span class="min-w-0 flex-1 truncate">{@render children?.()}</span>
	<Icon name="chevron-right" size="sm" class="text-muted-foreground" />
</DropdownMenuPrimitive.SubTrigger>
