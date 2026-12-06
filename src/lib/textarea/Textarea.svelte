<script lang="ts" module>
	import type { HTMLTextareaAttributes } from 'svelte/elements';
	import type { WithElementRef, WithoutChildren } from '../utils/index.js';

	export type TextareaProps = WithoutChildren<
		WithElementRef<HTMLTextareaAttributes, HTMLTextAreaElement>
	>;
</script>

<script lang="ts">
	import { fieldClass } from '../input/Input.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		value = $bindable(),
		class: className,
		...rest
	}: TextareaProps = $props();
</script>

<!--
	@component
	A multi-line field that grows with its text, from three lines up.

	```svelte
	<Textarea bind:value={notes} placeholder="What changed in this run" />
	```
-->
<textarea
	bind:this={ref}
	data-slot="textarea"
	class={cn(fieldClass, 'field-sizing-content min-h-16 py-1.5', className)}
	bind:value
	{...rest}></textarea>
