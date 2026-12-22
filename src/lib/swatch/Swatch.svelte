<script lang="ts" module>
	export interface SwatchProps {
		/** Any CSS colour: a series token, a label's, a saved hex. */
		color: string;
		/** `sm` 8px (a row's dot), `md` 12px (a legend's, a picker's). */
		size?: 'sm' | 'md';
		/** Said for it, when the colour means something not written beside it. */
		label?: string;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { color, size = 'md', label, class: className }: SwatchProps = $props();
</script>

<!--
	@component
	A colour's chip: one radius and one edge for every series, label and project colour, so a
	pale one still shows on the page.

	```svelte
	<Swatch color={colors.of(run.id)} /> {run.name}
	```
-->
<span
	data-slot="swatch"
	class={cn(
		'inline-block flex-none rounded-xs shadow-[inset_0_0_0_1px_oklch(0_0_0/0.12)] dark:shadow-[inset_0_0_0_1px_oklch(1_0_0/0.12)]',
		size === 'sm' ? 'size-2' : 'size-3',
		className
	)}
	style:background={color}
	role={label ? 'img' : undefined}
	aria-label={label}
	aria-hidden={label ? undefined : 'true'}
></span>
