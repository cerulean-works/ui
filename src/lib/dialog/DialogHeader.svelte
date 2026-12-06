<script lang="ts" module>
	import type { HTMLAttributes } from 'svelte/elements';
	import type { WithElementRef } from '../utils/index.js';

	export type DialogHeaderProps = WithElementRef<HTMLAttributes<HTMLDivElement>>;
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { ref = $bindable(null), class: className, children, ...rest }: DialogHeaderProps = $props();
</script>

<!-- @component The title and, when it adds something, a description. -->
<div bind:this={ref} data-slot="dialog-header" class={cn('grid gap-1', className)} {...rest}>
	{@render children?.()}
</div>
