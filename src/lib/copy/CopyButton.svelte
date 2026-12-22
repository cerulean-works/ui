<script lang="ts" module>
	import type { ButtonProps } from '../button/Button.svelte';

	export interface CopyButtonProps {
		/** What goes on the clipboard. */
		text: string;
		/** The button's name and hint (default `Copy`): `Copy run ID`, `Copy key`. */
		label?: string;
		/** Default `icon-sm` (28px); `icon-xs` (24px) inside a row or a block. */
		size?: Extract<ButtonProps['size'], 'icon-xs' | 'icon-sm' | 'icon-bar'>;
		/** Once the text is on the clipboard. */
		oncopied?: () => void;
		class?: string;
	}
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import { COPIED_MS, copyText } from './copy.svelte.js';
	import { cn } from '../utils/index.js';

	let {
		text,
		label = 'Copy',
		size = 'icon-sm',
		oncopied,
		class: className
	}: CopyButtonProps = $props();

	let copied = $state(false);
	let timer: ReturnType<typeof setTimeout> | undefined;

	async function copy() {
		if (!(await copyText(text))) return;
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
	aria-label={copied ? 'Copied' : label}
	{@attach hint(copied ? 'Copied' : label)}
	onclick={copy}
/>
