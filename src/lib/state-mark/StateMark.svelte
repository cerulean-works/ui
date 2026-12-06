<script lang="ts" module>
	import type { StateTone } from './tone.js';

	export interface StateMarkProps {
		/**
		 * The state, in the app's own word: `running`, `crashed`, `PENDING`. Known words take
		 * their colour (see `stateTone`); any other is faint.
		 */
		state: StateTone | (string & {});
		/** The words beside the dot (default: the state, capitalised): `3 provisioning`. */
		label?: string;
		/** The dot alone, its words as a hint and for screen readers: a row's lead mark. */
		dot?: boolean;
		class?: string;
	}

	// Static class strings per tone, so Tailwind sees each one.
	const DOT: Record<StateTone, string> = {
		running: 'bg-state-running',
		finished: 'bg-state-finished',
		preempting: 'bg-state-preempting',
		failed: 'bg-state-failed',
		idle: 'bg-state-idle'
	};
</script>

<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';
	import { cn } from '../utils/index.js';
	import { stateTone } from './tone.js';

	let { state, label, dot = false, class: className }: StateMarkProps = $props();

	const tone = $derived(stateTone(state));
	// `OUT_OF_MEMORY` reads as `Out of memory`.
	const words = $derived(
		label ?? (state.charAt(0).toUpperCase() + state.slice(1).toLowerCase()).replaceAll('_', ' ')
	);
	// Finished and idle are the quiet cases, so the eye lands on what is moving or went wrong.
	const quiet = $derived(tone === 'finished' || tone === 'idle');
</script>

<!--
	@component
	A run's, job's or node's state: a still 6px dot in its colour and its words. Still on
	purpose: the colour already says it is running, and a page of pulsing rows says nothing more.

	```svelte
	<StateMark state={run.state} />
	<StateMark state="running" label="3 provisioning" />
	<StateMark state={node.state} dot />
	```
-->
{#if dot}
	<span
		data-slot="state-mark"
		data-tone={tone}
		class={cn('inline-grid size-3 flex-none place-items-center', className)}
		role="img"
		aria-label={words}
		{@attach hint(words)}
	>
		<span class={['size-1.5 rounded-full', DOT[tone]]}></span>
	</span>
{:else}
	<span
		data-slot="state-mark"
		data-tone={tone}
		class={cn(
			'inline-flex min-w-0 items-center gap-1.5 text-body whitespace-nowrap',
			quiet ? 'text-muted-foreground' : 'text-foreground',
			className
		)}
	>
		<span class={['size-1.5 flex-none rounded-full', DOT[tone]]} aria-hidden="true"></span>
		<span class="truncate">{words}</span>
	</span>
{/if}
