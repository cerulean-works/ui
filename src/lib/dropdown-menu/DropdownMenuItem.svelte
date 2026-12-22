<script lang="ts" module>
	import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';
	import type { Snippet } from 'svelte';
	import type { IconName } from '../icon/icons.js';
	import type { WithoutChildrenOrChild } from '../utils/index.js';

	export type DropdownMenuItemProps = WithoutChildrenOrChild<DropdownMenuPrimitive.ItemProps> & {
		children?: Snippet;
		/** `destructive` for an item that deletes or can't be undone. */
		variant?: 'default' | 'destructive';
		/** A leading icon. */
		icon?: IconName;
		/** Its keyboard shortcut, drawn as keycaps on the right: `'⌘ D'`, `'G then R'`. */
		shortcut?: string;
		/** The keymap's id of what it does: its keys are drawn from the keymap, never typed. */
		action?: string;
		/** Indents the text to line up with items that have an icon. */
		inset?: boolean;
		/** Makes the item a link. */
		href?: string;
	};
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import Keys from '../keys/Keys.svelte';
	import { findKeymap } from '../keys/keymap.svelte.js';
	import { cn } from '../utils/index.js';
	import { menuItem } from './styles.js';

	let {
		ref = $bindable(null),
		class: className,
		variant = 'default',
		icon,
		shortcut,
		action,
		inset = false,
		href,
		children,
		...rest
	}: DropdownMenuItemProps = $props();

	const keymap = findKeymap();
	const keys = $derived(shortcut ?? (action ? keymap?.lookup(action) : undefined));
</script>

<!--
	@component
	A menu row: runs `onSelect` and closes the menu, or follows `href`.

	```svelte
	<DropdownMenu.Item icon="copy" shortcut="⌘ C" onSelect={copyId}>Copy run ID</DropdownMenu.Item>
	<DropdownMenu.Item icon="external-link" href="/runs/42">Open in new tab</DropdownMenu.Item>
	<DropdownMenu.Item icon="trash" variant="destructive" onSelect={remove}>Delete</DropdownMenu.Item>
	```
-->
{#snippet body()}
	{#if icon}
		<Icon
			name={icon}
			size="sm"
			class={variant === 'destructive' ? 'text-destructive' : 'text-muted-foreground'}
		/>
	{/if}
	<span class="min-w-0 flex-1 truncate">{@render children?.()}</span>
	{#if keys}
		<Keys {keys} />
	{/if}
{/snippet}

<DropdownMenuPrimitive.Item
	bind:ref
	data-slot="dropdown-menu-item"
	data-action={action}
	data-variant={variant}
	data-inset={inset || undefined}
	class={cn(
		menuItem,
		'data-[variant=destructive]:text-destructive',
		'data-[variant=destructive]:data-highlighted:bg-destructive/10',
		className
	)}
	{...rest}
>
	{#snippet child({ props })}
		{#if href}
			<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- callers pass resolved paths -->
			<a {href} {...props}>{@render body()}</a>
		{:else}
			<div {...props}>{@render body()}</div>
		{/if}
	{/snippet}
</DropdownMenuPrimitive.Item>
