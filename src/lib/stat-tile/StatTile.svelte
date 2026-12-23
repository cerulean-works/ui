<script lang="ts" module>
	import type { Snippet } from 'svelte';

	export interface StatTileProps {
		/**
		 * What the figure is: the tile's accessible name, drawn only with `titled` (the figure and
		 * its unit usually say it).
		 */
		title: string;
		/**
		 * Draws the title above the figure, for a figure its unit doesn't name: a metric's last
		 * value (`eval/loss` `2.023`), a ratio.
		 */
		titled?: boolean;
		/** The figure, formatted by the caller; `null` while there is none yet (a faint dash). */
		value: string | number | null;
		/** Beside the figure, muted: `NTD`, `GPUs`, `GB`. */
		unit?: string;
		/** What the figure is out of, after it: `of 256`. */
		total?: string | number;
		/** A change, signed (`+12%`, `-3`): an arrow up or down by its sign, after the figure. */
		delta?: string;
		/** A share of a whole, 0 to 1, drawn as a bar along the bottom. */
		meter?: number;
		/** `warn` (amber) or `failed` (red) colours the figure and the bar: low credits, over quota. */
		tone?: 'default' | 'warn' | 'failed';
		/** A small chart under the figure, at the tile's width (a Spark). */
		chart?: Snippet;
		/** The source didn't answer: one line in place of the figure (`true` says "Didn't answer"). */
		failed?: boolean | string;
		/** Where the whole tile leads: the full view, another app. */
		href?: string;
		/**
		 * Its place on a landing page: its bar grows from the left, staggered by this index and
		 * 140ms after `--arrive-delay` (default 220ms), and inside a `data-arriving` box (the
		 * page's first load) the tile rises in before it. Unset, it shows at once.
		 */
		arrive?: number;
		class?: string;
	}

	const FIGURE = { default: '', warn: 'text-state-preempting', failed: 'text-state-failed' };
	const BAR = {
		default: 'bg-foreground/35',
		warn: 'bg-state-preempting',
		failed: 'bg-state-failed'
	};
</script>

<script lang="ts">
	import { hint } from '../hint/index.js';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let {
		title,
		titled = false,
		value,
		unit,
		total,
		delta,
		meter,
		tone = 'default',
		chart,
		failed = false,
		href,
		arrive,
		class: className
	}: StatTileProps = $props();

	const shown = $derived(typeof value === 'number' ? value.toLocaleString('en-US') : value);
	const falling = $derived(delta?.trim().startsWith('-') || delta?.trim().startsWith('−'));
	/** What follows the figure, muted: `of 256 GPUs`. */
	const after = $derived(
		[
			total != null &&
				words().of(typeof total === 'number' ? total.toLocaleString('en-US') : total),
			unit
		]
			.filter(Boolean)
			.join(' ')
	);
	const share = $derived(meter == null ? null : Math.min(1, Math.max(0, meter)));
</script>

<!--
	@component
	One figure, as big as the tile allows, with no visible title: the figure and its unit say what
	it is (`1,204,880 NTD`), and `title` names it for screen readers. A figure no unit names (a
	metric's value) shows its title: `titled`.

	```svelte
	<StatTile title="Credits left" value={1204880} unit="NTD" meter={0.42} />
	<StatTile title="GPUs in use" value={213} total={256} unit="GPUs" delta="+12" />
	<StatTile title="Records today" value="4.2M" failed />
	<StatTile title="eval/loss" titled value="2.023" chart={spark} />
	```
-->
<svelte:element
	this={href ? 'a' : 'div'}
	{href}
	data-slot="stat-tile"
	data-tone={tone}
	class={cn(
		'flex min-w-0 flex-col gap-1 rounded-lg bg-card p-4 text-card-foreground',
		href && 'transition-colors hover:bg-muted',
		arrive != null && '[[data-arriving]_&]:animate-arrive',
		className
	)}
	style:--arrive-i={arrive}
	role={href ? undefined : 'group'}
	aria-label={href ? undefined : title}
>
	<!-- A link is named by its content, so its title leads it there (for screen readers only). -->
	{#if titled}
		<p class="truncate text-small text-muted-foreground" {@attach hint(title)}>{title}</p>
	{:else if href}<span class="sr-only">{title}:</span>{/if}
	{#if failed}
		<p class="flex h-8.5 items-center gap-2 text-body text-muted-foreground">
			<span class="size-1.5 flex-none rounded-full bg-state-failed" aria-hidden="true"></span>
			{typeof failed === 'string' ? failed : words().didNotAnswer}
		</p>
	{:else}
		<p class="flex min-w-0 items-baseline gap-1.5 whitespace-nowrap">
			<span
				class={[
					'text-display font-semibold tabular-nums',
					value == null ? 'text-faint' : FIGURE[tone]
				]}
			>
				{shown ?? '–'}
			</span>
			{#if after}
				<span class="truncate text-body text-muted-foreground tabular-nums">{after}</span>
			{/if}
			{#if delta}
				<span
					class="ml-auto flex flex-none items-center gap-0.5 self-center text-small text-muted-foreground tabular-nums"
				>
					<Icon name={falling ? 'arrow-down' : 'arrow-up'} size="xs" /><span class="sr-only">
						{falling ? 'down' : 'up'}
					</span>{delta.replace(/^[+−-]/, '')}
				</span>
			{/if}
		</p>
	{/if}
	{#if chart}
		<div class="mt-2 h-10 min-w-0">{@render chart()}</div>
	{/if}
	{#if share != null && !failed}
		<div
			class="mt-auto h-1 overflow-hidden rounded-full bg-muted"
			role="meter"
			aria-label={title}
			aria-valuemin={0}
			aria-valuemax={1}
			aria-valuenow={share}
			aria-valuetext="{Math.round(share * 100)}%"
		>
			<!-- A new reading eases to its width; on a landing page the bar grows in after its tile. -->
			<div
				class={[
					'h-full rounded-full transition-[width] duration-(--motion-data) ease-(--motion-ease)',
					arrive != null && 'origin-left animate-grow-x',
					BAR[tone]
				]}
				style:width="{share * 100}%"
				style:--grow-delay={arrive == null
					? undefined
					: `calc(var(--arrive-delay, 220ms) + ${140 + arrive * 45}ms)`}
			></div>
		</div>
	{/if}
</svelte:element>
