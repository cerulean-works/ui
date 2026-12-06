<script lang="ts" module>
	import { Select as SelectPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type SelectItemProps = WithoutChildrenOrChild<SelectPrimitive.ItemProps> & {
		/** The row's content when it is more than its `label`. */
		children?: Snippet;
	};
</script>

<script lang="ts">
	import { menuItem } from '../dropdown-menu/styles.js';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		value,
		label,
		children: content,
		...rest
	}: SelectItemProps = $props();
</script>

<!--
	@component
	One choice, ticked on the right while chosen. Its `label` is what the trigger shows and what
	typing matches.

	```svelte
	<Select.Item value="a100" label="A100 80GB" />
	```
-->
<SelectPrimitive.Item
	bind:ref
	{value}
	{label}
	data-slot="select-item"
	class={cn(menuItem, 'pr-8', className)}
	{...rest}
>
	{#snippet children({ selected })}
		<span class="min-w-0 flex-1 truncate">
			{#if content}{@render content()}{:else}{label ?? value}{/if}
		</span>
		{#if selected}
			<Icon name="check" size="sm" class="absolute right-2" />
		{/if}
	{/snippet}
</SelectPrimitive.Item>
