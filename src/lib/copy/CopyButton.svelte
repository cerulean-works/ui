<script lang="ts" module>
	import type { ButtonProps } from '../button/Button.svelte';

	export interface CopyButtonProps {
		/** What goes on the clipboard. */
		text: string;
		/** The button's name and hint (default `Copy`): `Copy run ID`, `Copy key`. */
		label?: string;
		/** Default `icon-sm` (28px); `icon-xs` (24px) inside a row or a block. */
		size?: Extract<ButtonProps['size'], 'icon-xs' | 'icon-sm' | 'icon-bar'>;
		/** The element showing the text: selected when the browser blocks the clipboard. */
		shown?: HTMLElement;
		/** Once the text is on the clipboard. */
		oncopied?: () => void;
		class?: string;
	}

	/** How long the check stays before the copy icon comes back. */
	export const COPIED_MS = 1500;
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { toast } from '../toast/index.js';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let {
		text,
		label = words().copy,
		size = 'icon-sm',
		shown,
		oncopied,
		class: className
	}: CopyButtonProps = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		try {
			await navigator.clipboard.writeText(text);
		} catch {
			// No clipboard (plain http away from localhost, or permission refused).
			// The text may be a secret, so the message never carries it.
			if (shown) getSelection()?.selectAllChildren(shown);
			toast.error(shown ? words().copySelected : words().copyFailed(''));
			return;
		}
		copied = true;
		clearTimeout(timer);
		timer = setTimeout(() => (copied = false), COPIED_MS);
		oncopied?.();
	}

	$effect(() => () => clearTimeout(timer));
</script>

<!--
	@component
	Copies a text, then confirms with a check for a moment. Icon only, named and hinted by
	`label`.

	```svelte
	<CopyButton text={run.id} label="Copy run ID" />
	```
-->
<Button
	variant="ghost"
	{size}
	icon={copied ? 'check' : 'copy'}
	class={cn(
		'text-muted-foreground hover:text-foreground',
		copied && 'text-state-finished hover:text-state-finished [&_svg]:animate-pop-in',
		className
	)}
	aria-label={copied ? words().copied : label}
	{@attach hint(copied ? words().copied : label)}
	onclick={copy}
/>
