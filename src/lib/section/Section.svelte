<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface SectionProps {
		/** The section's heading. */
		title: string;
		/** A count after the heading, muted: `Members 12`. */
		count?: number | string | null;
		/** At the right of the heading row: the section's own small buttons. */
		actions?: Snippet;
		/** The heading's id, for links to the section; the section is labelled by it. */
		id?: string;
		children: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { title, count = null, actions, id, children, class: className }: SectionProps = $props();

	const uid = $props.id();
	const headingId = $derived(id ?? `${uid}-heading`);
</script>

<!--
	@component
	A part of a page: a 32px heading row, its actions at the right, then the content. Sections
	after the first keep 32px above them.

	```svelte
	<Section title="Checkpoints" count={12}>
		{#snippet actions()}
			<Button variant="quiet" size="sm" icon="download">Export</Button>
		{/snippet}
		<CheckpointTable {checkpoints} />
	</Section>
	```
-->
<section data-slot="section" class={cn('not-first:mt-8', className)} aria-labelledby={headingId}>
	<div class="mb-2 flex h-8 items-center gap-2">
		<h2 id={headingId} class="min-w-0 truncate text-body font-medium text-foreground">
			{title}
			{#if count != null}
				<span class="ml-1 font-normal text-muted-foreground tabular-nums">{count}</span>
			{/if}
		</h2>
		{#if actions}
			<div class="ml-auto flex flex-none items-center gap-1">{@render actions()}</div>
		{/if}
	</div>
	{@render children()}
</section>
