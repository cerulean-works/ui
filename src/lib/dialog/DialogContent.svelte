<script lang="ts" module>
	import { Dialog as DialogPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	/** The centred panel Dialog and AlertDialog share. */
	export const dialogContentClass = [
		// Never taller than the window: a long form scrolls inside it, its buttons within reach.
		'fixed top-1/2 left-1/2 z-50 grid max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-sm',
		'-translate-1/2 gap-4 overflow-y-auto',
		'rounded-xl bg-popover p-5 text-body text-popover-foreground shadow-popover outline-none',
		'data-[state=closed]:animate-rise-out data-[state=open]:animate-rise-in'
	];

	export type DialogContentProps = WithoutChildrenOrChild<DialogPrimitive.ContentProps> & {
		children: Snippet;
		/** Draws the corner close button (default `true`). */
		showCloseButton?: boolean;
		/** Passed to the portal: `to` a container, or `disabled` to render in place. */
		portalProps?: WithoutChildrenOrChild<DialogPrimitive.PortalProps>;
	};
</script>

<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';
	import { cn } from '../utils/index.js';
	import DialogClose from './DialogClose.svelte';
	import DialogOverlay from './DialogOverlay.svelte';
	import { words } from '../words/index.js';

	let {
		ref = $bindable(null),
		class: className,
		showCloseButton = true,
		portalProps,
		children,
		...rest
	}: DialogContentProps = $props();
</script>

<!--
	@component
	The dialog itself, over a dimmed page, 384px wide unless given a `max-w-*` class. Esc and a
	click outside close it, and focus returns to the trigger.

	```svelte
	<Dialog.Root bind:open>
		<Dialog.Trigger icon="pencil">Rename</Dialog.Trigger>
		<Dialog.Content>
			<Dialog.Header>
				<Dialog.Title>Rename run</Dialog.Title>
			</Dialog.Header>
			<Input bind:value={name} />
			<Dialog.Footer>
				<Dialog.Close>Cancel</Dialog.Close>
				<Button variant="primary" onclick={save}>Save</Button>
			</Dialog.Footer>
		</Dialog.Content>
	</Dialog.Root>
	```
-->
<DialogPrimitive.Portal {...portalProps}>
	<DialogOverlay />
	<DialogPrimitive.Content
		bind:ref
		data-slot="dialog-content"
		class={cn(
			dialogContentClass,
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
