<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface DetailSplitProps {
		/** The content, which scrolls itself (a page body, charts, a log). */
		children: Snippet;
		/** The pane at the right: `Properties` groups. Without it the content takes the width. */
		pane?: Snippet;
		/** The pane's name for assistive tech (default `Properties`). */
		label?: string;
		/** On a phone the pane folds into a Details row above the content: the one or two facts
		 * worth seeing folded, muted beside it. */
		summary?: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import { layerOpen, typing } from '../keys/dom.js';
	import { MediaQuery } from 'svelte/reactivity';
	import { cn } from '../utils/index.js';
	import { detailPane } from './pane.svelte.js';
	import { words } from '../words/index.js';

	// md and up the pane is beside the content and `]` hides it; below, its Details row folds it.
	const wide = new MediaQuery('min-width: 768px');

	/**
	 * A thing's page split, Linear's issue page: the content, then its properties in a pane at the
	 * right on the same plane, behind a 1px rule. `]` (or `DetailPaneToggle`) hides and shows it at
	 * once, as the sidebar (Harry, 2026-12-22: an eased width re-lays a large table every frame);
	 * hidden on one page, it stays hidden on the next. The pane grows
	 * with the window from 280 to 400px, its rows 40px. Below 768px it folds into a Details row
	 * above the content.
	 *
	 *   <div class="flex h-full flex-col">
	 *     <PageHeader title="sweep-17">
	 *       {#snippet actions()}<DetailPaneToggle />{/snippet}
	 *     </PageHeader>
	 *     <DetailSplit>...{#snippet pane()}<Properties>...</Properties>{/snippet}</DetailSplit>
	 *   </div>
	 */
	let {
		children,
		pane,
		label = words().properties,
		summary,
		class: className
	}: DetailSplitProps = $props();

	const id = $props.id();
	/** The phone's Details row, open: for this page only. */
	let details = $state(false);

	function onkeydown(e: KeyboardEvent) {
		if (!pane || e.key !== ']' || e.defaultPrevented || typing(e) || layerOpen()) return;
		// ⌘ ] and Ctrl ] are the browser's Forward: only a bare `]` is the pane's.
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		e.preventDefault();
		detailPane.open = !detailPane.open;
	}
</script>

<svelte:window {onkeydown} />

<div data-slot="detail-split" class={cn('relative flex min-h-0 flex-1 max-md:flex-col', className)}>
	{#if pane && !detailPane.open}
		<!-- Hidden, the pane comes back from the page's right edge. -->
		<button
			type="button"
			tabindex="-1"
			aria-hidden="true"
			class="group/edge absolute inset-y-0 right-0 z-10 hidden w-[5px] cursor-w-resize md:block"
			{@attach hint(`${words().showPane(label)}  ]`)}
			onclick={() => (detailPane.open = true)}
		>
			<span
				class="absolute inset-y-0 right-0 w-px bg-transparent transition-colors group-hover/edge:bg-border"
			></span>
		</button>
	{/if}
	<div class="relative flex min-h-0 min-w-0 flex-1 flex-col overflow-y-auto">
		{@render children()}
	</div>
	<!-- After the content in the page's order, so Tab reaches the content first; on a phone it
		still shows above it. -->
	{#if pane}
		<aside
			aria-label={label}
			data-open={detailPane.open || undefined}
			class="pane relative flex-none max-md:order-first max-md:border-b max-md:border-divider"
		>
			<!-- Its left edge closes it: a 7px target with a hover line. -->
			<button
				type="button"
				tabindex="-1"
				aria-hidden="true"
				class="group/edge absolute inset-y-0 -left-[4px] z-10 hidden w-[7px] cursor-e-resize md:block"
				{@attach hint(`${words().hidePane(label)}  ]`)}
				onclick={() => (detailPane.open = false)}
			>
				<span
					class="absolute inset-y-0 left-[3px] w-px bg-transparent transition-colors group-hover/edge:bg-border"
				></span>
			</button>
			<Button
				variant="ghost"
				class="h-9 w-full justify-start gap-2 rounded-none px-5 md:hidden"
				aria-expanded={details}
				aria-controls="{id}-pane"
				onclick={() => (details = !details)}
			>
				<span class="flex-none font-medium">{words().details}</span>
				{#if summary}
					<span class="flex min-w-0 items-center gap-2 truncate font-normal text-muted-foreground">
						{@render summary()}
					</span>
				{/if}
				<Icon
					name="chevron-down"
					class={['ml-auto flex-none text-muted-foreground', details && 'rotate-180']}
				/>
			</Button>
			<div
				id="{id}-pane"
				inert={wide.current ? !detailPane.open : !details}
				class={[
					'body px-5 py-4 max-md:max-h-[55dvh] max-md:overflow-y-auto max-md:pt-0 md:h-full md:overflow-y-auto',
					!details && 'max-md:hidden'
				]}
			>
				{@render pane()}
			</div>
		</aside>
	{/if}
</div>

<style>
	/* The pane opens and shuts at once; its body keeps its own width, so nothing inside reflows. */
	@media (min-width: 768px) {
		.pane {
			--pane-width: clamp(280px, 24vw, 400px);
			width: 0;
			overflow: hidden;
			/* The 1px rule, drawn inside: closed, the pane takes no width at all. */
			box-shadow: inset 1px 0 var(--divider);
		}
		.pane[data-open] {
			width: var(--pane-width);
		}
		.body {
			width: var(--pane-width);
		}
		.pane :global([data-slot='property']:not(.flex-col)) {
			align-items: center;
		}
	}
</style>
