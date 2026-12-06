<script lang="ts" module>
	import { Separator as SeparatorPrimitive } from 'bits-ui';

	export type SeparatorProps = SeparatorPrimitive.RootProps;
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		orientation = 'horizontal',
		decorative = true,
		class: className,
		...rest
	}: SeparatorProps = $props();
</script>

<!--
	@component
	A hairline rule between groups. Decorative by default (hidden from assistive tech); pass
	`decorative={false}` when it separates content a reader should know about.

	```svelte
	<Separator />
	<Separator orientation="vertical" class="h-4" />
	```
-->
<SeparatorPrimitive.Root
	bind:ref
	data-slot="separator"
	{orientation}
	{decorative}
	class={cn(
		'shrink-0 bg-divider',
		orientation === 'horizontal' ? 'h-px w-full' : 'w-px self-stretch',
		className
	)}
	{...rest}
/>
