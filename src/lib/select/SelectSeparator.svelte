<script lang="ts">
	import { Separator as SeparatorPrimitive } from 'bits-ui';
	import { cn } from '../utils/index.js';

	let { ref = $bindable(null), class: className, ...rest }: SeparatorPrimitive.RootProps = $props();
</script>

<!-- @component A rule between groups of choices. -->
<SeparatorPrimitive.Root
	bind:ref
	data-slot="select-separator"
	decorative
	class={cn('-mx-1 my-1 h-px bg-divider', className)}
	{...rest}
/>
