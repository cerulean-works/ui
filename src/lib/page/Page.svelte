<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { PageHeaderProps, PageWidth } from './PageHeader.svelte';

	export interface PageProps extends Omit<PageHeaderProps, 'class'> {
		/**
		 * The page's column, header and content alike: `full` the whole pane (tables that scroll
		 * inside it), `wide` a centred 1024px column (default), `narrow` a centred 704px column
		 * (forms, settings). Every one is inset 20px, the header title's edge.
		 */
		width?: PageWidth;
		/** The page's content, under its header; it scrolls, the header stays. */
		children: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import PageHeader, { COLUMN } from './PageHeader.svelte';

	let {
		title,
		breadcrumbs,
		badges,
		actions,
		toolbar,
		width = 'wide',
		children,
		class: className
	}: PageProps = $props();
</script>

<!--
	@component
	The shell of a page: its header, then its content scrolling under it. It fills its parent's
	height: place it in the app shell's `<main>`, which stays the app's one landmark.

	```svelte
	<Page title="Members" breadcrumbs={[{ label: 'llama-3-8b-sft', href: projectHref }]}>
		{#snippet actions()}
			<Button variant="quiet" size="bar" icon="user-plus">Invite</Button>
		{/snippet}
		<Section title="Owners">...</Section>
	</Page>
	```
-->
<div data-slot="page" class={cn('flex min-h-0 flex-1 flex-col', className)}>
	<PageHeader {title} {breadcrumbs} {badges} {actions} {toolbar} {width} />
	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<div class={['flex-1', COLUMN[width], width !== 'full' && 'pt-6 pb-16']}>
			{@render children()}
		</div>
	</div>
</div>
