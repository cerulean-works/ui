<script lang="ts" module>
	import type { MeterState } from './meter.js';

	export interface MeterProps {
		/** What is measured, and the accessible name: `GPUs`, `Memory`. */
		label: string;
		/** The reading now. */
		value: number;
		/** The whole it is out of. Given, the meter leads with the share and draws a bar. */
		max?: number;
		/** The unit after the amounts: `of 126 GB`. */
		unit?: string;
		/** Recent readings, oldest first: drawn as a spark from 0 to `max` instead of the bar. */
		values?: readonly (number | null)[];
		/** The state colour of the bar or spark, and of the share when it is not `running`. */
		state?: MeterState;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import Bar from './Bar.svelte';
	import Spark from './Spark.svelte';
	import { amount, percent, share } from './meter.js';
	import { words } from '../words/index.js';

	let {
		label,
		value,
		max,
		unit,
		values,
		state = 'running',
		class: className
	}: MeterProps = $props();

	/** The share takes the state's colour only when the state is news. */
	const tones: Partial<Record<MeterState, string>> = {
		preempting: 'text-state-preempting',
		failed: 'text-state-failed'
	};
	const headline = $derived(max == null ? amount(value) : percent(share(value, max)));
	const detail = $derived(
		[max == null ? '' : words().outOf(amount(value), amount(max)), unit].filter(Boolean).join(' ')
	);
</script>

<!--
	@component
	One measure: its name, the share first when it is out of a whole, what it is out of, and a bar
	or the recent readings under them.

	```svelte
	<Meter label="GPUs" value={213} max={256} />
	<Meter label="Memory" value={88.2} max={126} unit="GB" values={memoryHistory} />
	<Meter label="Queued" value={42} unit="jobs" />
	```
-->
<div
	class={cn('grid min-w-0 gap-1.5', className)}
	role={max == null ? 'group' : 'meter'}
	aria-label={label}
	aria-valuemin={max == null ? undefined : 0}
	aria-valuemax={max}
	aria-valuenow={max == null ? undefined : value}
	aria-valuetext={max == null ? undefined : `${headline}, ${detail}`}
>
	<p class="flex min-w-0 items-baseline gap-2 whitespace-nowrap">
		<span class="text-subtle">{label}</span>
		<span class={['font-medium tabular-nums', tones[state]]}>{headline}</span>
		{#if detail}
			<span class="truncate text-small text-faint tabular-nums">{detail}</span>
		{/if}
	</p>
	{#if values}
		<Spark {values} min={0} {max} color="var(--state-{state})" class="h-11" />
	{:else if max != null}
		<Bar {value} {max} {state} />
	{/if}
</div>
