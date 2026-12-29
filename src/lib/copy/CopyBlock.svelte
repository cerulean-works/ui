<script lang="ts" module>
	export interface CopyBlockProps {
		/** The text shown and copied: a command, a key, a URL. Lines break where it does. */
		text: string;
		/** The copy button's name and hint (default `Copy`). */
		label?: string;
		/** Wraps long lines instead of scrolling them: a key or token, read whole. */
		wrap?: boolean;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import CopyButton from './CopyButton.svelte';
	import { words } from '../words/index.js';

	let { text, label = words().copy, wrap = false, class: className }: CopyBlockProps = $props();

	let code = $state<HTMLElement>();
</script>

<!--
	@component
	A monospace block to copy, with its CopyButton on the right. When the browser blocks the
	clipboard, the text is selected to copy by hand.

	```svelte
	<CopyBlock text="uv run flock eval --suite mmlu sweep-17" label="Copy command" />
	<CopyBlock text={token} label="Copy token" wrap />
	```
-->
<!-- min-w-0: in a grid or flex row, a long line scrolls rather than widening the column. -->
<div
	data-slot="copy-block"
	class={cn('flex min-w-0 items-start gap-1 rounded-md bg-muted py-1 pr-1 pl-3', className)}
>
	<!-- Focusable, so a line longer than the block scrolls from the keyboard. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
	<pre
		class={[
			'min-w-0 flex-1 py-0.5 font-mono text-small leading-5',
			wrap ? 'break-all whitespace-pre-wrap' : 'overflow-x-auto'
		]}
		tabindex={wrap ? undefined : 0}><code bind:this={code}>{text}</code></pre>
	<CopyButton {text} {label} shown={code} size="icon-xs" class="hover:bg-background/60" />
</div>
