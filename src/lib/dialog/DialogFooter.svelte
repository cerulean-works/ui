<script lang="ts" module>
	import type { HTMLAttributes } from 'svelte/elements';
	import type { WithElementRef } from '../utils/index.js';

	export type DialogFooterProps = WithElementRef<HTMLAttributes<HTMLDivElement>>;
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { ref = $bindable(null), class: className, children, ...rest }: DialogFooterProps = $props();
</script>

<!-- @component The actions, right-aligned, the main one last; stacked on a narrow screen. -->
<div
	bind:this={ref}
	data-slot="dialog-footer"
	class={cn('flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}
	{...rest}
>
	{@render children?.()}
</div>
