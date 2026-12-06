<script lang="ts" module>
	import { Popover as PopoverPrimitive } from 'bits-ui';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type PopoverContentProps = PopoverPrimitive.ContentProps & {
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<PopoverPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		class: className,
		sideOffset = 4,
		align = 'center',
		portalProps,
		...rest
	}: PopoverContentProps = $props();
</script>

<!--
	@component
	A 288px panel that grows from its trigger. Esc and a click outside close it.

	```svelte
	<Popover.Root>
		<Popover.Trigger icon="message-square">Note</Popover.Trigger>
		<Popover.Content align="start">
			<Textarea bind:value={note} />
			<Button variant="primary" size="sm" onclick={save}>Add note</Button>
		</Popover.Content>
	</Popover.Root>
	```
-->
<PopoverPrimitive.Portal {...portalProps}>
	<PopoverPrimitive.Content
		bind:ref
		data-slot="popover-content"
		{sideOffset}
		{align}
		class={cn(
			'z-50 flex w-72 flex-col gap-2.5 rounded-lg bg-popover p-2.5 text-body text-popover-foreground',
			'origin-(--bits-popover-content-transform-origin) shadow-popover outline-none',
			'data-[state=closed]:animate-pop-out data-[state=open]:animate-pop-in',
			className
		)}
		{...rest}
	/>
</PopoverPrimitive.Portal>
