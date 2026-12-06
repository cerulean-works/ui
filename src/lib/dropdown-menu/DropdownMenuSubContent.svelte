<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuSubContentProps = DropdownMenuPrimitive.SubContentProps & {
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<DropdownMenuPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { dimBesideOpenSubmenu, menuSurface } from './styles.js';

	let {
		ref = $bindable(null),
		class: className,
		alignOffset = -4,
		portalProps,
		...rest
	}: DropdownMenuSubContentProps = $props();
</script>

<!--
	@component
	A submenu, beside its `SubTrigger`, its first row level with the trigger's. Reaching for it
	diagonally keeps it open.

	```svelte
	<DropdownMenu.Sub>
		<DropdownMenu.SubTrigger icon="folder-input">Move to</DropdownMenu.SubTrigger>
		<DropdownMenu.SubContent>
			<DropdownMenu.Item>baselines</DropdownMenu.Item>
		</DropdownMenu.SubContent>
	</DropdownMenu.Sub>
	```
-->
<DropdownMenuPrimitive.Portal {...portalProps}>
	<DropdownMenuPrimitive.SubContent
		bind:ref
		data-slot="dropdown-menu-sub-content"
		{alignOffset}
		class={cn(
			menuSurface,
			dimBesideOpenSubmenu,
			'max-h-(--bits-dropdown-menu-content-available-height) min-w-40',
			'origin-(--bits-dropdown-menu-content-transform-origin)',
			className
		)}
		{...rest}
	/>
</DropdownMenuPrimitive.Portal>
