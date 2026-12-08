<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface SwapProps {
		/** What is shown: a new key fades the new content in over the old, in the same cell. */
		key: unknown;
		/** The new content's fade, in ms. Default `350`. */
		duration?: number;
		/** How long the new content waits before it fades in, in ms. Default `150`. */
		delay?: number;
		/** The old content's fade out, in ms. Default `200`. */
		out?: number;
		/** Classes for the cell both stack in. */
		class?: string;
		children: Snippet;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { swapIn, swapOut } from './motion.js';

	let {
		key,
		duration = 350,
		delay = 150,
		out = 200,
		class: className,
		children
	}: SwapProps = $props();
</script>

<!--
	@component
	A crossfade: when `key` changes, the old content fades out while the new fades in over it,
	both stacked in one grid cell so nothing around them moves. The first content shows at once.

	```svelte
	<Swap key={metric}>
		<Curve {metric} />
	</Swap>
	<Swap key={run.id} duration={700} delay={350} out={350}>…</Swap>
	```
-->
<div data-slot="swap" class={cn('grid min-h-0 min-w-0', className)}>
	{#key key}
		<div
			class="col-start-1 row-start-1 flex min-h-0 min-w-0 flex-col"
			in:swapIn={{ duration, delay }}
			out:swapOut={{ duration: out }}
		>
			{@render children()}
		</div>
	{/key}
</div>
