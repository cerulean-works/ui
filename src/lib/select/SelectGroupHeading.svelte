<script lang="ts">
	import { Select as SelectPrimitive } from 'bits-ui';
	import { menuHeading } from '../dropdown-menu/styles.js';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		...rest
	}: SelectPrimitive.GroupHeadingProps = $props();
</script>

<!-- @component Names a `Select.Group`. -->
<SelectPrimitive.GroupHeading
	bind:ref
	data-slot="select-group-heading"
	class={cn(menuHeading, className)}
	{...rest}
/>
