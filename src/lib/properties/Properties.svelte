<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PropertiesProps {
		/** The group's name, for screen readers; groups stand apart by a rule, not a heading. */
		label?: string;
		/** Its `Property` rows. */
		children: Snippet;
		/** The labels' column: `wide` for long ones (`Allocation expires`), 128px, 160px from sm. */
		labels?: 'normal' | 'wide';
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { label, children, labels = 'normal', class: className }: PropertiesProps = $props();
</script>

<!--
	@component
	A details pane's list of properties. Groups after the first stand apart by a rule.

	```svelte
	<Properties label="Run">
		<Property label="State"><StateMark state={run.state} /></Property>
		<Property label="Owner" value={run.owner} />
		<Property label="Commit" value={run.commit} mono />
	</Properties>
	```
-->
<dl
	data-slot="properties"
	class={cn(
		'grid border-divider [[data-slot=properties]+&]:mt-2 [[data-slot=properties]+&]:border-t',
		'[[data-slot=properties]+&]:pt-2',
		labels === 'wide' && '[&_dt]:w-32 sm:[&_dt]:w-40',
		className
	)}
	aria-label={label}
>
	{@render children()}
</dl>
