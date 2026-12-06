<script lang="ts">
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		...rest
	}: DropdownMenuPrimitive.SeparatorProps = $props();
</script>

<!-- @component A rule between groups of items. -->
<DropdownMenuPrimitive.Separator
	bind:ref
	data-slot="dropdown-menu-separator"
	class={cn('-mx-1 my-1 h-px bg-divider', className)}
	{...rest}
/>
