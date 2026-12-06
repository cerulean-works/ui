<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuContentProps = DropdownMenuPrimitive.ContentProps & {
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
		sideOffset = 4,
		align = 'start',
		portalProps,
		...rest
	}: DropdownMenuContentProps = $props();
</script>

<!--
	@component
	The menu, grown from its trigger, at least as wide as the trigger. Arrow keys move, typing
	jumps to an item, ArrowRight opens a submenu.

	```svelte
	<DropdownMenu.Root>
		<DropdownMenu.Trigger variant="quiet" size="icon-sm" icon="ellipsis" aria-label="Run actions" />
		<DropdownMenu.Content>
			<DropdownMenu.Item icon="pencil" shortcut="R">Rename</DropdownMenu.Item>
			<DropdownMenu.Separator />
			<DropdownMenu.Item icon="trash" variant="destructive">Delete</DropdownMenu.Item>
		</DropdownMenu.Content>
	</DropdownMenu.Root>
	```
-->
<DropdownMenuPrimitive.Portal {...portalProps}>
	<DropdownMenuPrimitive.Content
		bind:ref
		data-slot="dropdown-menu-content"
		{sideOffset}
		{align}
		class={cn(
			menuSurface,
			dimBesideOpenSubmenu,
			'max-h-(--bits-dropdown-menu-content-available-height)',
			'min-w-[max(11rem,var(--bits-dropdown-menu-anchor-width))]',
			'origin-(--bits-dropdown-menu-content-transform-origin)',
			className
		)}
		{...rest}
	/>
</DropdownMenuPrimitive.Portal>
