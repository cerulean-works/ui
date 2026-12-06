<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { BreadcrumbItem } from '../breadcrumbs/Breadcrumbs.svelte';

	export interface PageHeaderProps {
		/** The page's name, its `<h1>`: the trail's last step. */
		title: string;
		/** The steps before the title, outermost first. */
		breadcrumbs?: readonly BreadcrumbItem[];
		/** Beside the title: a state mark, the page's ⋯ menu. */
		badges?: Snippet;
		/** At the right of the row: the page's quiet `bar` buttons, the main one last. */
		actions?: Snippet;
		/** A 36px row under the title: view tabs, filters, search. */
		toolbar?: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import Breadcrumbs from '../breadcrumbs/Breadcrumbs.svelte';
	import { cn } from '../utils/index.js';

	let {
		title,
		breadcrumbs = [],
		badges,
		actions,
		toolbar,
		class: className
	}: PageHeaderProps = $props();
</script>

<!--
	@component
	A page's header: one 44px row with the trail, the title as its last step, and the page's
	actions at the right. Nothing wraps, so moving between pages never shifts it.

	```svelte
	<PageHeader title="sweep-17" breadcrumbs={[{ label: 'Runs', href: '/runs' }]}>
		{#snippet badges()}<StateMark state="running" />{/snippet}
		{#snippet actions()}<Button variant="quiet" size="bar" icon="pause">Pause</Button>{/snippet}
	</PageHeader>
	```
-->
<header data-slot="page-header" class={cn('flex-none', className)}>
	<div class={['flex h-11 items-center gap-2 px-5', !toolbar && 'border-b border-divider']}>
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
	{#if toolbar}
		<div class="flex h-9 items-center gap-1 border-b border-divider px-3">
			{@render toolbar()}
		</div>
	{/if}
</header>
