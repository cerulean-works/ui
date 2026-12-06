<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuCheckboxItemProps =
		WithoutChildrenOrChild<DropdownMenuPrimitive.CheckboxItemProps> & { children?: Snippet };
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { menuItem } from './styles.js';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		closeOnSelect = false,
		class: className,
		children: label,
		...rest
	}: DropdownMenuCheckboxItemProps = $props();
</script>

<!--
	@component
	A row that toggles, ticked on the right. The menu stays open, so several can be set in turn.

	```svelte
	<DropdownMenu.CheckboxItem bind:checked={showArchived}>Archived runs</DropdownMenu.CheckboxItem>
	```
-->
<DropdownMenuPrimitive.CheckboxItem
	bind:ref
	bind:checked
	bind:indeterminate
	{closeOnSelect}
	data-slot="dropdown-menu-checkbox-item"
	class={cn(menuItem, 'pr-8', className)}
	{...rest}
>
	{#snippet children({ checked, indeterminate })}
		<span class="min-w-0 flex-1 truncate">{@render label?.()}</span>
		<span class="absolute right-2 flex">
			{#if indeterminate}
				<Icon name="minus" size="sm" />
			{:else if checked}
				<Icon name="check" size="sm" />
			{/if}
		</span>
	{/snippet}
</DropdownMenuPrimitive.CheckboxItem>
