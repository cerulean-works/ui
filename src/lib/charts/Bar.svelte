<script lang="ts" module>
	import type { MeterState } from './meter.js';

	export interface BarProps {
		/** How much is used, done or spent. */
		value: number;
		/** The whole `value` is out of. Default `1`, for a share. */
		max?: number;
		/** The accessible name. Unset, the bar is decoration beside a number that says it. */
		label?: string;
		/** The state colour. Default `running`, the calm blue while all is fine. */
		state?: MeterState;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { percent } from '../format/format.js';
	import { share } from './meter.js';

	let { value, max = 1, label, state = 'running', class: className }: BarProps = $props();

	const fraction = $derived(share(value, max));
	const aria = $derived(
		label
			? {
					role: 'meter',
					'aria-label': label,
					'aria-valuemin': 0,
					'aria-valuemax': max,
					'aria-valuenow': value,
					'aria-valuetext': percent(fraction)
				}
			: { 'aria-hidden': true }
	);
</script>

<!--
	@component
	A thin bar filled to `value` of `max`, in a state's colour: a tile's foot, a quota row.

	```svelte
	<Bar value={0.62} label="Budget spent" />
	<Bar value={213} max={256} state="preempting" label="GPUs in use" />
	```
-->
<div class={cn('h-1 w-full overflow-hidden rounded-full bg-border', className)} {...aria}>
	<!-- The width eases so a new reading is seen to move, not just to be different. -->
	<div
		class="h-full rounded-full transition-[width] duration-(--motion-data) ease-(--motion-ease)"
		style:width="{fraction * 100}%"
		style:background="var(--state-{state})"
	></div>
</div>
