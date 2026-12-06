<script lang="ts" module>
	import { Tabs as TabsPrimitive } from 'bits-ui';

	export type TabsVariant = 'line' | 'segmented';

	export type TabsListProps = TabsPrimitive.ListProps & {
		/**
		 * `line` (default): underlined tabs, 36px, so in a 36px bar the active tab's line lands on
		 * the bar's bottom rule. `segmented`: a compact pill group, for a small choice of view.
		 */
		variant?: TabsVariant;
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		variant = 'line',
		class: className,
		...rest
	}: TabsListProps = $props();
</script>

<!--
	@component
	The row of tabs. Arrow keys move between them.

	```svelte
	<Tabs.Root bind:value={tab}>
		<Tabs.List aria-label="Run">
			<Tabs.Trigger value="overview">Overview</Tabs.Trigger>
			<Tabs.Trigger value="logs">Logs</Tabs.Trigger>
		</Tabs.List>
		<Tabs.Content value="overview">...</Tabs.Content>
	</Tabs.Root>
	```
-->
<TabsPrimitive.List
	bind:ref
	data-slot="tabs-list"
	data-variant={variant}
	class={cn(
		'group/tabs-list inline-flex w-fit items-center',
		variant === 'line' ? 'h-9 gap-4' : 'h-8 gap-0.5 rounded-md border p-0.5',
		className
	)}
	{...rest}
/>
