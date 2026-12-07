<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface HeightBoxProps {
		/** How long a change of height takes, in ms. Default `--motion-base`. */
		duration?: number;
		/** Classes for the outer box, which clips while it eases. */
		class?: string;
		children: Snippet;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { MOTION } from './motion.js';

	let { duration = MOTION.base, class: className, children }: HeightBoxProps = $props();

	/** The content's own height, which the box eases to. Unset until measured. */
	let height = $state<number>();
</script>

<!--
	@component
	A box that eases to its content's height as the content grows and shrinks, so rows coming and
	going move what is below them instead of making it jump.

	```svelte
	<HeightBox>
		{#each rows as row (row.id)}<Row {row} />{/each}
	</HeightBox>
	```
-->
<div
	data-slot="height-box"
	class={cn('overflow-hidden transition-[height] ease-(--motion-ease)', className)}
	style:transition-duration="{duration}ms"
	style:height={height == null ? undefined : `${height}px`}
>
	<div bind:offsetHeight={height}>{@render children()}</div>
</div>
