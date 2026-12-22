<script lang="ts" module>
	export interface LogTextProps {
		/** The log as read, escape sequences and all. */
		text: string;
		/** Its accessible name: `Function output`, `Worker log`. */
		name: string;
		/** Emphasise tracebacks and ERROR/WARNING prefixes (default true). ANSI colour always shows. */
		highlight?: boolean;
		/** Lines the platform writes, not the program (a worker's notices): shown muted. */
		muted?: RegExp;
		/** Its classes: a height cap (default `max-h-128`). */
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { renderLog } from './ansi.js';

	// A line's end, kept as text in the preformatted block.
	const NL = '\n';

	let { text, name, highlight = true, muted, class: className }: LogTextProps = $props();

	const lines = $derived(renderLog(text, { highlight, muted }));
</script>

<!--
	@component
	A program's log, its ANSI colour drawn in the theme's terminal colours, tracebacks and
	ERROR/WARNING picked out. Text nodes and class names only, never markup: nothing a program
	wrote becomes HTML. Focusable, so the keyboard scrolls it (WCAG 2.1.1).

	```svelte
	<LogText text={output} name="Function output" />
	<LogText text={worker} name="Worker log" muted={/^(Nest worker|nest: )/} />
	```
-->
<!-- svelte-ignore a11y_no_noninteractive_tabindex -->
<pre
	class={cn(
		'max-h-128 w-full overflow-auto rounded-md bg-card p-3 font-mono text-small leading-[1.5] break-words whitespace-pre-wrap',
		className
	)}
	tabindex="0"
	aria-label={name}>{#each lines as line, i (i)}<span
			class={line.kind === 'platform' ? 'text-muted-foreground' : undefined}
			>{#each line.spans as span, j (j)}{#if span.cls}<span class={span.cls}>{span.text}</span
					>{:else}{span.text}{/if}{/each}</span
		>{NL}{/each}</pre>
