<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

	export type DropdownMenuGroupHeadingProps = DropdownMenuPrimitive.GroupHeadingProps & {
		/** Indents the text to line up with items that have an icon. */
		inset?: boolean;
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { menuHeading } from './styles.js';

	let {
		ref = $bindable(null),
		class: className,
		inset = false,
		...rest
	}: DropdownMenuGroupHeadingProps = $props();
</script>

<!--
	@component
	Names a `Group` or `RadioGroup`; it labels the group for screen readers too.

	```svelte
	<DropdownMenu.Group>
		<DropdownMenu.GroupHeading>Sort by</DropdownMenu.GroupHeading>
		...
	</DropdownMenu.Group>
	```
-->
<DropdownMenuPrimitive.GroupHeading
	bind:ref
	data-slot="dropdown-menu-group-heading"
	data-inset={inset || undefined}
	class={cn(menuHeading, 'data-inset:pl-7.5', className)}
	{...rest}
/>
