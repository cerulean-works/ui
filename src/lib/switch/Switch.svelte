<script lang="ts" module>
	import { Switch as SwitchPrimitive } from 'bits-ui';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type SwitchProps = WithoutChildrenOrChild<SwitchPrimitive.RootProps>;
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		checked = $bindable(false),
		class: className,
		...rest
	}: SwitchProps = $props();
</script>

<!--
	@component
	A 16px on/off switch, for a setting that applies at once. A choice that waits for a Save
	button is a `Checkbox`.

	```svelte
	<Label><Switch bind:checked={notify} /> Email me when a run fails</Label>
	```
-->
<SwitchPrimitive.Root
	bind:ref
	bind:checked
	data-slot="switch"
	class={cn(
		'peer group/switch relative inline-flex h-4 w-7 shrink-0 items-center rounded-full p-0.5',
		'transition-colors outline-none after:absolute after:-inset-1.5',
		'data-[state=checked]:bg-primary data-[state=unchecked]:bg-faint',
		'aria-invalid:ring-1 aria-invalid:ring-destructive',
		'data-disabled:cursor-not-allowed data-disabled:opacity-50',
		className
	)}
	{...rest}
>
	<SwitchPrimitive.Thumb
		data-slot="switch-thumb"
		class={[
			'pointer-events-none block size-3 rounded-full bg-background transition-transform',
			'data-[state=checked]:translate-x-3'
		]}
	/>
</SwitchPrimitive.Root>
