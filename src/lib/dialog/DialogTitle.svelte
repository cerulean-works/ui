<script lang="ts">
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import { cn } from '../utils/index.js';

	let { ref = $bindable(null), class: className, ...rest }: DialogPrimitive.TitleProps = $props();
</script>

<!-- @component The dialog's name, read out when it opens. Every dialog has one. -->
<DialogPrimitive.Title
	bind:ref
	data-slot="dialog-title"
	class={cn('text-large font-medium text-foreground', className)}
	{...rest}
/>
