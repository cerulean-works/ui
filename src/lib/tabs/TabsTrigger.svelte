<script lang="ts" module>
	import { Tabs as TabsPrimitive } from 'bits-ui';
	import type { IconName } from '../icon/icons.js';

	export type TabsTriggerProps = TabsPrimitive.TriggerProps & {
		/** A leading icon. */
		icon?: IconName;
	};

	/** A tab's look in each list variant, for links that switch views as tabs do. */
	export const tabsTriggerClass = [
		'relative inline-flex h-full items-center gap-1.5 text-body font-medium whitespace-nowrap',
		'text-muted-foreground transition-colors hover:text-foreground',
		'data-[state=active]:text-foreground data-disabled:pointer-events-none data-disabled:opacity-50',
		// line: an underline on the list's bottom edge
		'group-data-[variant=line]/tabs-list:px-0.5',
		'after:absolute after:inset-x-0 after:-bottom-px after:h-0.5 after:bg-foreground after:opacity-0',
		'group-data-[variant=line]/tabs-list:data-[state=active]:after:opacity-100',
		// segmented: the chosen one filled, as a quiet button that is on
		'group-data-[variant=segmented]/tabs-list:rounded-sm group-data-[variant=segmented]/tabs-list:px-2',
		'group-data-[variant=segmented]/tabs-list:data-[state=active]:bg-muted'
	];
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		ref = $bindable(null),
		icon,
		class: className,
		children,
		...rest
	}: TabsTriggerProps = $props();
</script>

<!--
	@component
	One tab: shows the `Tabs.Content` with the same `value`.

	```svelte
	<Tabs.Trigger value="logs" icon="scroll-text">Logs</Tabs.Trigger>
	```
-->
<TabsPrimitive.Trigger
	bind:ref
	data-slot="tabs-trigger"
	class={cn(tabsTriggerClass, className)}
	{...rest}
>
	{#if icon}
		<Icon name={icon} size="sm" />
	{/if}
	{@render children?.()}
</TabsPrimitive.Trigger>
