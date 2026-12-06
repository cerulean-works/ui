<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		...rest
	}: DialogPrimitive.DescriptionProps = $props();
</script>

<!-- @component One line under the title, only when it says what the title doesn't. -->
<DialogPrimitive.Description
	bind:ref
	data-slot="dialog-description"
	class={cn(
		'text-body text-muted-foreground *:[a]:underline *:[a]:underline-offset-3 *:[a]:hover:text-foreground',
		className
	)}
	{...rest}
/>
