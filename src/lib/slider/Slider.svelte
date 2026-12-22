<script lang="ts">
	import { Slider as SliderPrimitive } from 'bits-ui';
	import { cn, type WithoutChildrenOrChild } from '../utils/index.js';

	let {
		ref = $bindable(null),
		value = $bindable(),
		orientation = 'horizontal',
		class: className,
		...rest
	}: WithoutChildrenOrChild<SliderPrimitive.RootProps> = $props();
</script>

<!--
	@component
	A value on a range, dragged or stepped with the arrows: smoothing, a panel's setting. Give
	`type="single"` (or `multiple` for a range) as bits-ui's Slider takes it. The cast: a
	discriminated union and the destructuring a bindable needs don't get along.

	```svelte
	<Slider type="single" bind:value={smoothing} min={0} max={0.99} step={0.01} aria-label="Smoothing" />
	```
-->
<SliderPrimitive.Root
	bind:ref
	bind:value={value as never}
	{orientation}
	data-slot="slider"
	class={cn(
		'relative flex w-full touch-none items-center select-none data-disabled:opacity-50',
		'data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40',
		'data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col',
		className
	)}
	{...rest}
>
	{#snippet children({ thumbItems })}
		<span
			class={[
				'relative grow overflow-hidden rounded-full bg-muted',
				orientation === 'horizontal' ? 'h-1 w-full' : 'h-full w-1'
			]}
		>
			<SliderPrimitive.Range
				class={['absolute bg-primary', orientation === 'horizontal' ? 'h-full' : 'w-full']}
			/>
		</span>
		{#each thumbItems as thumb (thumb.index)}
			<SliderPrimitive.Thumb
				index={thumb.index}
				class="relative block size-3 shrink-0 rounded-full border border-ring bg-background select-none after:absolute after:-inset-2 focus-visible:ring-2 focus-visible:ring-ring/40 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50"
			/>
		{/each}
	{/snippet}
</SliderPrimitive.Root>
