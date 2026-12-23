<script lang="ts" module>
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import { tv, type WithoutChildrenOrChild } from '../utils/index.js';

	/** Each side's edge, size and where it slides in from. */
	const sheetVariants = tv({
		base: [
			'fixed z-50 flex flex-col gap-4 overflow-y-auto bg-popover p-5 text-body text-popover-foreground',
			'shadow-popover outline-none',
			'data-[state=closed]:animate-sheet-out data-[state=open]:animate-sheet-in'
		],
		variants: {
			side: {
				top: 'inset-x-0 top-0 max-h-[80dvh] border-b [--sheet-from:translateY(-100%)]',
				right: 'inset-y-0 right-0 w-3/4 max-w-sm border-l [--sheet-from:translateX(100%)]',
				bottom: 'inset-x-0 bottom-0 max-h-[80dvh] border-t [--sheet-from:translateY(100%)]',
				left: 'inset-y-0 left-0 w-3/4 max-w-sm border-r [--sheet-from:translateX(-100%)]'
			}
		},
		defaultVariants: { side: 'right' }
	});

	export type SheetSide = 'top' | 'right' | 'bottom' | 'left';

	export type SheetContentProps = WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		children: Snippet;
		/** The edge it slides in from (default `right`). */
		side?: SheetSide;
		/** Draws the corner close button (default `true`). */
		showCloseButton?: boolean;
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<DialogPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import DialogClose from '../dialog/DialogClose.svelte';
	import DialogOverlay from '../dialog/DialogOverlay.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let {
		ref = $bindable(null),
		class: className,
		side = 'right',
		showCloseButton = true,
		portalProps,
		children,
		...rest
	}: SheetContentProps = $props();
</script>

<!--
	@component
	A panel that slides in from an edge of the page, over a dimmed page. Its footer sits at the
	bottom.

	```svelte
	<Sheet.Root>
		<Sheet.Trigger variant="quiet" size="bar" icon="sliders-horizontal">Filters</Sheet.Trigger>
		<Sheet.Content side="right">
			<Sheet.Header><Sheet.Title>Filters</Sheet.Title></Sheet.Header>
			...
			<Sheet.Footer><Sheet.Close>Done</Sheet.Close></Sheet.Footer>
		</Sheet.Content>
	</Sheet.Root>
	```
-->
<DialogPrimitive.Portal {...portalProps}>
	<DialogOverlay />
	<DialogPrimitive.Content
		bind:ref
		data-slot="sheet-content"
		data-side={side}
		class={cn(
			sheetVariants({ side }),
			'*:data-[slot=dialog-footer]:mt-auto',
			showCloseButton && '[&_[data-slot=dialog-title]]:pr-8',
			className
		)}
		{...rest}
	>
		{@render children()}
		{#if showCloseButton}
			<DialogClose
				variant="quiet"
				size="icon-sm"
				icon="x"
				aria-label={words().close}
				class="absolute top-4 right-4"
				{@attach hint(`${words().close}  Esc`)}
			/>
		{/if}
	</DialogPrimitive.Content>
</DialogPrimitive.Portal>
