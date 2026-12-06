<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { PageHeaderProps } from './PageHeader.svelte';

	export type PageWidth = 'full' | 'wide' | 'narrow';

	export interface PageProps extends Omit<PageHeaderProps, 'class'> {
		/**
		 * The content's width: `full` the whole pane (tables that scroll inside it), `wide` a
		 * centred 1024px column (default), `narrow` a centred 704px column (forms, settings).
		 */
		width?: PageWidth;
		/** The page's content, under its header; it scrolls, the header stays. */
		children: Snippet;
		class?: string;
	}

	const WIDTH: Record<PageWidth, string> = {
		full: '',
		wide: 'mx-auto w-full max-w-5xl px-5 pt-6 pb-16',
		narrow: 'mx-auto w-full max-w-176 px-5 pt-6 pb-16'
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import PageHeader from './PageHeader.svelte';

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
	<PageHeader {title} {breadcrumbs} {badges} {actions} {toolbar} />
	<div class="flex min-h-0 flex-1 flex-col overflow-y-auto">
		<div class={['flex-1', WIDTH[width]]}>{@render children()}</div>
	</div>
</div>
