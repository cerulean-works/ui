<script lang="ts" module>
	import { Checkbox as CheckboxPrimitive } from 'bits-ui';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type CheckboxProps = WithoutChildrenOrChild<CheckboxPrimitive.RootProps>;
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		indeterminate = $bindable(false),
		class: className,
		...rest
	}: CheckboxProps = $props();
</script>

<!--
	@component
	A 16px checkbox. Wrap it in a `Label` to give it text; `indeterminate` for a parent whose
	children are partly checked.

	```svelte
	<Label><Checkbox bind:checked={archived} /> Show archived runs</Label>
	<Checkbox bind:checked={all} indeterminate={some} aria-label="Select all runs" />
	```
-->
<CheckboxPrimitive.Root
	bind:ref
	bind:checked
	bind:indeterminate
	data-slot="checkbox"
	class={cn(
		'peer relative grid size-4 shrink-0 place-items-center rounded-xs border border-faint bg-background',
		'transition-colors outline-none after:absolute after:-inset-1.5',
		'data-[state=checked]:border-primary data-[state=checked]:bg-primary data-[state=checked]:text-primary-foreground',
		'data-[state=indeterminate]:border-primary data-[state=indeterminate]:bg-primary data-[state=indeterminate]:text-primary-foreground',
		'disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
		className
	)}
	{...rest}
>
	{#snippet children({ checked, indeterminate })}
		{#if indeterminate}
			<Icon name="minus" size="xs" />
		{:else if checked}
			<Icon name="check" size="xs" />
		{/if}
	{/snippet}
</CheckboxPrimitive.Root>
