<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface PropertyProps {
		/** The muted name at the left: `Owner`, `GPUs`. */
		label: string;
		/** A plain value; pass children instead for anything richer (a mark, a link, avatars). */
		value?: string | number | null;
		/** Monospace, for machine names: an ID, a digest, a path. */
		mono?: boolean;
		/** The value under the label at the pane's full width: a list, a long path. */
		stack?: boolean;
		children?: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let {
		label,
		value,
		mono = false,
		stack = false,
		children,
		class: className
	}: PropertyProps = $props();
</script>

<!--
	@component
	One row of `Properties`: the label at the left, the value beside it. A long value wraps under
	itself, never under the label; a missing one shows a faint dash.

	```svelte
	<Property label="GPUs" value={8} />
	<Property label="Owner"><Avatar name={owner} size="xs" /> {owner}</Property>
	```
-->
<div
	data-slot="property"
	class={cn(
		'flex text-body',
		stack ? 'flex-col gap-1 py-1.5' : 'min-h-10 items-baseline gap-3 py-2.5',
		className
	)}
>
	<dt class={['flex-none truncate text-muted-foreground', !stack && 'w-24']}>{label}</dt>
	<dd
		class={[
			'flex min-w-0 flex-1 flex-wrap items-center gap-x-1.5 break-words text-foreground tabular-nums',
			mono && 'font-mono text-small'
		]}
	>
		{#if children}
			{@render children()}
		{:else if value != null && value !== ''}
			{value}
		{:else}
			<span class="text-faint">–</span>
		{/if}
	</dd>
</div>
