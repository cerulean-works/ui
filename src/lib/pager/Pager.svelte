<script lang="ts" module>
	export interface PagerProps {
		/** The page shown, from 1. */
		page: number;
		/** Rows a page holds. */
		size: number;
		/** Rows in all. */
		total: number;
		/** What's counted, plural: `Runs` (the nav's name, `Runs per page`). */
		label: string;
		/** A page's address: the arrows are links (preloaded on hover). Or `onpage`. */
		href?: (page: number) => string;
		/** Turns to a page, when there is no address for it. */
		onpage?: (page: number) => void;
		/** The page sizes offered, with `onsize`: a `50 per page` menu. */
		sizes?: readonly number[];
		onsize?: (size: number) => void;
		class?: string;
	}

	const fmt = (n: number) => n.toLocaleString('en-US');
</script>

<script lang="ts">
	import Button from '../button/Button.svelte';
	import Icon from '../icon/Icon.svelte';
	import * as DropdownMenu from '../dropdown-menu/index.js';
	import { hint } from '../hint/index.js';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let {
		page,
		size,
		total,
		label,
		href,
		onpage,
		sizes,
		onsize,
		class: className
	}: PagerProps = $props();

	const pages = $derived(Math.max(1, Math.ceil(total / size)));
	const from = $derived(total ? (page - 1) * size + 1 : 0);
	const to = $derived(Math.min(total, page * size));
	// Digits are one width (tabular figures): the widest range has the most digits.
	const widest = $derived(fmt(Number('8'.repeat(String(Math.max(1, total)).length))));
	let open = $state(false);

	function resize(value: string) {
		// Closed first: a navigation re-renders the menu, which would otherwise stay open.
		open = false;
		const next = Number(value);
		if (next !== size) onsize?.(next);
	}
	const arrows = $derived([
		{ to: page - 1, name: words().previousPage, icon: 'chevron-left', off: page <= 1 },
		{ to: page + 1, name: words().nextPage, icon: 'chevron-right', off: page >= pages }
	] as const);
</script>

<!--
	@component
	A list's pages, in its view bar (never floating over its rows): `1–50 of 1,234`, the arrows,
	and the page size. The range keeps one width as the pages turn, so the arrows never move.

	```svelte
	<Pager page={q.page} size={q.size} {total} label="Runs" href={(p) => withPage(p)}
		sizes={[25, 50, 100]} onsize={resize} />
	```
-->
<nav
	data-slot="pager"
	class={cn('flex h-8 items-center gap-0.5 text-body tabular-nums', className)}
	aria-label={words().pages(label)}
>
	<span class="mr-1 inline-grid text-right">
		<span class="col-start-1 row-start-1">{fmt(from)}–{fmt(to)}</span>
		<!-- Drawn by CSS, so the copy isn't in the page's text. -->
		<span
			class="invisible col-start-1 row-start-1 before:content-[attr(data-widest)]"
			data-widest="{widest}–{widest}"
			aria-hidden="true"
		></span>
	</span>
	<span class="mr-1 text-muted-foreground">{words().ofRows(fmt(total))}</span>
	{#if pages > 1}
		{#each arrows as arrow (arrow.name)}
			<Button
				variant="ghost"
				size="icon-sm"
				icon={arrow.icon}
				href={href && !arrow.off ? href(arrow.to) : undefined}
				onclick={href ? undefined : () => onpage?.(arrow.to)}
				disabled={arrow.off}
				aria-label={arrow.name}
				{@attach hint(arrow.name)}
			/>
		{/each}
	{/if}
	{#if sizes?.length && onsize}
		<span class="mx-0.5 h-5 w-px bg-border" aria-hidden="true"></span>
		<!-- A menu, not a select: its items act on click, so the click doesn't land on the row
			under it. -->
		<DropdownMenu.Root bind:open>
			<DropdownMenu.Trigger variant="ghost" size="sm" class="font-normal">
				{words().perPage(size)}
				<Icon name="chevron-down" size="sm" class="text-muted-foreground" />
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="end" class="w-40">
				<DropdownMenu.Group>
					<DropdownMenu.GroupHeading>{words().perPage(label)}</DropdownMenu.GroupHeading>
					<DropdownMenu.RadioGroup value={String(size)} onValueChange={resize}>
						{#each sizes as n (n)}
							<DropdownMenu.RadioItem value={String(n)}>{n}</DropdownMenu.RadioItem>
						{/each}
					</DropdownMenu.RadioGroup>
				</DropdownMenu.Group>
			</DropdownMenu.Content>
		</DropdownMenu.Root>
	{/if}
</nav>
