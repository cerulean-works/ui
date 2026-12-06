<script lang="ts" module>
	import { Select as SelectPrimitive } from 'bits-ui';
	import type { WithoutChild, WithoutChildrenOrChild } from '../utils/index.js';

	export type SelectContentProps = WithoutChild<SelectPrimitive.ContentProps> & {
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<SelectPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import { menuSurface } from '../dropdown-menu/styles.js';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 4,
		portalProps,
		children,
		...rest
	}: SelectContentProps = $props();
</script>

<!--
	@component
	The list of choices, grown from the trigger and at least as wide. Long lists scroll, with an
	arrow at the end that has more.

	```svelte
	<Select.Content>
		<Select.Item value="gpu" label="gpu" />
		<Select.Item value="cpu" label="cpu" />
	</Select.Content>
	```
-->
<SelectPrimitive.Portal {...portalProps}>
	<SelectPrimitive.Content
		bind:ref
		{sideOffset}
		data-slot="select-content"
		class={cn(
			menuSurface,
			'max-h-(--bits-select-content-available-height) min-w-(--bits-select-anchor-width) p-0',
			'origin-(--bits-select-content-transform-origin)',
			className
		)}
		{...rest}
	>
		<SelectPrimitive.ScrollUpButton
			class="flex h-5 items-center justify-center text-muted-foreground"
		>
			<Icon name="chevron-up" size="sm" />
		</SelectPrimitive.ScrollUpButton>
		<SelectPrimitive.Viewport class="p-1">
			{@render children?.()}
		</SelectPrimitive.Viewport>
		<SelectPrimitive.ScrollDownButton
			class="flex h-5 items-center justify-center text-muted-foreground"
		>
			<Icon name="chevron-down" size="sm" />
		</SelectPrimitive.ScrollDownButton>
	</SelectPrimitive.Content>
</SelectPrimitive.Portal>
