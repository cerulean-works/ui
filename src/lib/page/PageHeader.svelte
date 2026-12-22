<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { BreadcrumbItem } from '../breadcrumbs/Breadcrumbs.svelte';

	export type PageWidth = 'full' | 'wide' | 'narrow';

	/**
	 * The page's one column, shared by its header, toolbar and content, so the title, the view
	 * bar and the first line of content start at one left edge and the actions end at the
	 * content's right edge, at every width.
	 */
	export const COLUMN: Record<PageWidth, string> = {
		full: 'w-full px-5',
		wide: 'mx-auto w-full max-w-5xl px-5',
		narrow: 'mx-auto w-full max-w-176 px-5'
	};

	export interface PageHeaderProps {
		/** The page's name, its `<h1>`: the trail's last step. */
		title: string;
		/** The steps before the title, outermost first. */
		breadcrumbs?: readonly BreadcrumbItem[];
		/** Beside the title: a state mark, the page's ⋯ menu. */
		badges?: Snippet;
		/** At the right of the row: the page's quiet `bar` buttons, the main one last. */
		actions?: Snippet;
		/** A 44px row under the title: view tabs, filters, display, search. */
		toolbar?: Snippet;
		/** The column it lines up with: the page's width (default `full`). */
		width?: PageWidth;
		class?: string;
	}
</script>

<script lang="ts">
	import Breadcrumbs from '../breadcrumbs/Breadcrumbs.svelte';
	import SidebarToggle from '../sidebar/SidebarToggle.svelte';
	import { findSidebar } from '../sidebar/state.svelte.js';
	import { cn } from '../utils/index.js';

	let {
		title,
		breadcrumbs = [],
		badges,
		actions,
		toolbar,
		width = 'full',
		class: className
	}: PageHeaderProps = $props();

	// With the sidebar hidden (or a closed drawer), its toggle leads the header, as Linear's.
	const sidebar = findSidebar();
</script>

<!--
	@component
	A page's header: one 44px row with the trail, the title as its last step, and the page's
	actions at the right, all on one centre line and inside the page's column. Nothing wraps, so
	moving between pages never shifts it.

	```svelte
	<PageHeader title="sweep-17" breadcrumbs={[{ label: 'Runs', href: '/runs' }]}>
		{#snippet badges()}<StateMark state="running" />{/snippet}
		{#snippet actions()}<Button variant="quiet" size="bar" icon="pause">Pause</Button>{/snippet}
	</PageHeader>
	```
-->
<header data-slot="page-header" class={cn('flex-none', className)}>
	<div class={[!toolbar && 'border-b border-divider']}>
		<div class={['flex h-11 items-center gap-2', COLUMN[width]]}>
			<!-- Also while the sidebar is open beside the page, hidden by CSS from md up: before the
				window is read (the server's frame) a phone already has its toggle, so nothing shifts. -->
			{#if sidebar && (!sidebar.shown || !sidebar.drawer)}
				<!-- Pulled into the inset, so its icon sits on the column's left edge. -->
				<span class={['-ml-1.5 flex-none', sidebar.shown && 'md:hidden']}><SidebarToggle /></span>
			{/if}
			<Breadcrumbs items={breadcrumbs} class="flex-initial">
				<!-- On its own (a top-level page) the title is a step larger; after crumbs it is their
			     size, set apart only by weight and colour. -->
				<h1
					class={[
						'min-w-0 truncate font-medium text-foreground',
						breadcrumbs.length ? 'text-body' : 'text-large'
					]}
				>
					{title}
				</h1>
			</Breadcrumbs>
			{#if badges}
				<div class="flex flex-none items-center gap-2">{@render badges()}</div>
			{/if}
			{#if actions}
				<div class="ml-auto flex flex-none items-center gap-1">{@render actions()}</div>
			{/if}
		</div>
	</div>
	{#if toolbar}
		<div class="border-b border-divider">
			<!-- Quiet controls carry their own 8px inset: their text starts at the title's edge. -->
			<div class={cn('flex h-11 items-center gap-1', COLUMN[width], 'px-3')}>
				{@render toolbar()}
			</div>
		</div>
	{/if}
</header>
