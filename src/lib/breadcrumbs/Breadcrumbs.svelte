<script lang="ts" module>
	import type { Snippet } from 'svelte';

	/** A step of the trail. */
	export interface BreadcrumbItem {
		label: string;
		/** Where the step leads; the app's router handles the plain link. */
		href?: string;
	}

	export interface BreadcrumbsProps {
		/** The steps, outermost first. The last is the current page, unless children follow. */
		items: readonly BreadcrumbItem[];
		/** The current page as the trail's last step (PageHeader puts its `<h1>` here). */
		children?: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let { items, children, class: className }: BreadcrumbsProps = $props();

	/** The index of the step just before the current page: the one a phone keeps. */
	const parent = $derived(children ? items.length - 1 : items.length - 2);
</script>

<!--
	@component
	Where a page is, Linear's way: each step a link, the last one the page itself. On a phone
	only the parent step stays, so there is always a way up.

	```svelte
	<Breadcrumbs items={[
		{ label: 'cerulean', href: '/cerulean' },
		{ label: 'llama-3-8b-sft', href: '/cerulean/llama-3-8b-sft' },
		{ label: 'sweep-17' }
	]} />
	```
-->
<!-- The chevron after a step goes with it on a phone. -->
{#snippet chevron(far: boolean)}
	<li aria-hidden="true" class={['flex-none text-faint', far && 'max-sm:hidden']}>
		<Icon name="chevron-right" size="sm" />
	</li>
{/snippet}

<nav aria-label={words().breadcrumbs} data-slot="breadcrumbs" class={cn('min-w-0', className)}>
	<ol class="flex min-w-0 items-center gap-1.5 text-body">
		{#each items as item, i (i)}
			{@const current = !children && i === items.length - 1}
			{@const far = i < parent}
			{#if i}{@render chevron(i - 1 < parent)}{/if}
			<li class={['min-w-0', current ? 'truncate' : 'flex-none', far && 'max-sm:hidden']}>
				{#if current}
					<span aria-current="page" class="truncate font-medium text-foreground">
						{item.label}
					</span>
				{:else if item.href}
					<!-- eslint-disable-next-line svelte/no-navigation-without-resolve -- the app resolves it -->
					<a href={item.href} class="text-muted-foreground hover:text-foreground">{item.label}</a>
				{:else}
					<span class="text-muted-foreground">{item.label}</span>
				{/if}
			</li>
		{/each}
		{#if children}
			{#if items.length}{@render chevron(false)}{/if}
			<li class="flex min-w-0 items-center" aria-current="page">{@render children()}</li>
		{/if}
	</ol>
</nav>
