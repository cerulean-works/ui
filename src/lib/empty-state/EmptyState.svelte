<script lang="ts" module>
	import type { Snippet } from 'svelte';
	import type { IconName } from '../icon/icons.js';

	export interface EmptyStateProps {
		/** What the place would hold, or what is wrong: `inbox`, `unplug`. */
		icon?: IconName;
		/** What is the case, briefly: `No runs yet`, `The master is unreachable`. */
		title: string;
		/**
		 * One sentence at most, and only when it says what the title doesn't: what happens next,
		 * or what to do. "No runs yet" needs none; "Runs appear as they start" earns its line.
		 */
		description?: string;
		/**
		 * One line where a list or a panel would be (a filtered table, a section): the title
		 * muted, actions beside it; no icon or description. Default a centred block.
		 */
		compact?: boolean;
		/**
		 * `error` when a service is unavailable or didn't answer: the icon turns red and the
		 * block is announced. Default `muted`.
		 */
		tone?: 'muted' | 'error';
		/** Under the text: a code block, an address in mono. */
		children?: Snippet;
		/** At the bottom: a button or two, or a link back. */
		actions?: Snippet;
		class?: string;
	}
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		icon,
		title,
		description,
		tone = 'muted',
		compact = false,
		children,
		actions,
		class: className
	}: EmptyStateProps = $props();
</script>

<!--
	@component
	The one block for a place with nothing to show: an empty list, a service that is unavailable
	or didn't answer. Centred in whatever holds it.

	```svelte
	<EmptyState icon="flask-conical" title="No runs yet" description="Runs appear as they start.">
		{#snippet actions()}<Button icon="plus">New run</Button>{/snippet}
	</EmptyState>
	<EmptyState icon="unplug" tone="error" title="The master is unreachable" />
	<EmptyState compact title="No runs match">
		{#snippet actions()}
			<Button variant="quiet" size="sm" onclick={clear}>Clear filters</Button>
		{/snippet}
	</EmptyState>
	```
-->
{#if compact}
	<div
		data-slot="empty-state"
		data-tone={tone}
		class={cn(
			'flex h-9 items-center gap-2 px-5 text-body',
			tone === 'error' ? 'text-destructive' : 'text-muted-foreground',
			className
		)}
		role={tone === 'error' ? 'alert' : undefined}
	>
		<span class="truncate">{title}</span>
		{#if actions}{@render actions()}{/if}
	</div>
{:else}
	<div
		data-slot="empty-state"
		data-tone={tone}
		class={cn('flex flex-col items-center px-5 py-12 text-center', className)}
		role={tone === 'error' ? 'alert' : undefined}
	>
		{#if icon}
			<span
				class={[
					'mb-3 grid size-9 place-items-center rounded-lg border',
					tone === 'error' ? 'border-destructive/30 text-destructive' : 'text-muted-foreground'
				]}
			>
				<Icon name={icon} size="md" />
			</span>
		{/if}
		<h2 class="text-body font-medium text-balance text-foreground">{title}</h2>
		{#if description}
			<p class="mt-1 max-w-sm text-body text-balance text-muted-foreground">{description}</p>
		{/if}
		{#if children}
			<div class="mt-4 w-full max-w-md text-left">{@render children()}</div>
		{/if}
		{#if actions}
			<div class="mt-5 flex flex-wrap items-center justify-center gap-2">{@render actions()}</div>
		{/if}
	</div>
{/if}
