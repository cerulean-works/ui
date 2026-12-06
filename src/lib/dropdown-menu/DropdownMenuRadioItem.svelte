<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuRadioItemProps =
		WithoutChildrenOrChild<DropdownMenuPrimitive.RadioItemProps> & { children?: Snippet };
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { menuItem } from './styles.js';

	let {
		ref = $bindable(null),
		closeOnSelect = false,
		class: className,
		children: label,
		...rest
	}: DropdownMenuRadioItemProps = $props();
</script>

<!--
	@component
	One choice of a `RadioGroup`, ticked on the right when chosen. The menu stays open.

	```svelte
	<DropdownMenu.RadioGroup bind:value={sort}>
		<DropdownMenu.RadioItem value="created">Created</DropdownMenu.RadioItem>
		<DropdownMenu.RadioItem value="name">Name</DropdownMenu.RadioItem>
	</DropdownMenu.RadioGroup>
	```
-->
<DropdownMenuPrimitive.RadioItem
	bind:ref
	{closeOnSelect}
	data-slot="dropdown-menu-radio-item"
	class={cn(menuItem, 'pr-8', className)}
	{...rest}
>
	{#snippet children({ checked })}
		<span class="min-w-0 flex-1 truncate">{@render label?.()}</span>
		{#if checked}
			<Icon name="check" size="sm" class="absolute right-2" />
		{/if}
	{/snippet}
</DropdownMenuPrimitive.RadioItem>
