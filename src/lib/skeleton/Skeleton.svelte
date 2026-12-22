<script lang="ts" module>
	export interface SkeletonProps {
		/** Sizes it: a line of text is `h-3` and as wide as the text it stands for. */
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { class: className }: SkeletonProps = $props();
</script>

<!--
	@component
	A still, muted bar where content is on its way, in the content's own place and size, so the
	page doesn't jump when it lands. Show it only once a wait has run past 400 ms (`Late`); a
	quick load shows nothing (design.md: no loading screens). It doesn't shimmer or pulse.

	```svelte
	{#if late.current}<Skeleton class="h-3 w-32" />{/if}
	```
-->
<span aria-hidden="true" class={cn('block h-3 w-full rounded-xs bg-muted', className)}></span>
