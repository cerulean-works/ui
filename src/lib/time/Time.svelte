<script lang="ts" module>
	import type { TimeValue } from '../format/format.js';

	export interface TimeProps {
		/** The time: a `Date`, milliseconds since the epoch or an ISO 8601 string. */
		value: TimeValue | null | undefined;
		class?: string;
	}

	/** The browser's time zone by name (`Asia/Taipei`), or empty where it can't say. */
	export function zoneName(): string {
		try {
			return Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
		} catch {
			return '';
		}
	}
</script>

<script lang="ts">
	import { ago, date, MISSING, timeOf } from '../format/format.js';
	import { hint } from '../hint/hint.svelte.js';
	import { clock, watch } from './ticker.svelte.js';

	let { value, class: className }: TimeProps = $props();

	const ms = $derived(timeOf(value));
	$effect(() => watch(ms));

	const valid = $derived(Number.isFinite(ms));
	// On the server the clock never ticks (and is shared by every request): its own now.
	const text = $derived(ago(ms, typeof window === 'undefined' ? Date.now() : clock.now));
	// Local first, its zone named, then UTC: one hover answers "when, for me and for the server".
	const detail = $derived(
		valid
			? `${date(ms, { time: true })} ${zoneName()}\n${date(ms, { utc: true, time: true })} UTC`
			: ''
	);
</script>

<!--
	@component
	A time as people say it (`3h ago`, `in 12m`, `Nov 2`), kept current by one shared clock that
	ticks less often as times age. Hovered, it gives the exact time, local and UTC (a screen
	reader hears it as the description).

	```svelte
	Started <Time value={run.started_at} />
	```
-->
{#if valid}
	{#key detail}
		<time
			datetime={new Date(ms).toISOString()}
			class={['tabular-nums', className]}
			{@attach hint(detail)}
		>
			{text}
		</time>
	{/key}
{:else}
	<span class={className}>{MISSING}</span>
{/if}
