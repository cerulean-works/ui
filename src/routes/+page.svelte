<script lang="ts">
	const SURFACES = ['background', 'sidebar', 'card', 'muted', 'popover', 'selection'];
	const TEXT = ['foreground', 'subtle', 'muted-foreground', 'faint', 'link', 'primary'];
	const RULES = ['border', 'divider', 'ring'];
	const STATES = ['running', 'finished', 'preempting', 'failed', 'idle'];
	const SERIES = [...Array.from({ length: 12 }, (_, i) => String(i + 1)), 'other'];
	const SIZES = [
		['display', '28 / 34', 'text-display'],
		['title', '20 / 28', 'text-title'],
		['large', '15 / 22', 'text-large'],
		['body', '13 / 20', 'text-body'],
		['small', '12 / 16', 'text-small'],
		['micro', '11 / 16', 'text-micro']
	];
</script>

{#snippet swatches(names: string[], prefix = '')}
	<div class="grid grid-cols-[repeat(auto-fill,minmax(7.5rem,1fr))] gap-2">
		{#each names as name (name)}
			<div class="grid gap-1.5">
				<div class="h-10 rounded-md border" style:background="var(--{prefix}{name})"></div>
				<code class="text-micro text-muted-foreground">{prefix}{name}</code>
			</div>
		{/each}
	</div>
{/snippet}

<div class="grid max-w-4xl gap-8">
	<p class="max-w-prose text-body text-subtle">
		Every colour below is derived from three inputs: <code>--theme-accent</code>,
		<code>--theme-background</code> and <code>--theme-contrast</code>. Try the accents and the
		contrast slider above.
	</p>
	{#each ['light', 'dark'] as mode (mode)}
		<section class={[mode, 'grid gap-5 rounded-lg border bg-background p-6 text-foreground']}>
			<h2 class="text-large font-medium capitalize">{mode}</h2>
			{@render swatches(SURFACES)}
			{@render swatches(TEXT)}
			{@render swatches(RULES)}
			{@render swatches(STATES, 'state-')}
			{@render swatches(SERIES, 'series-')}
		</section>
	{/each}
	<section class="grid gap-3">
		<h2 class="text-large font-medium">Type scale</h2>
		{#each SIZES as [name, metrics, size] (name)}
			<div class="flex items-baseline gap-6 border-b border-divider pb-2">
				<code class="w-28 flex-none text-small text-muted-foreground">text-{name}</code>
				<span class="w-16 flex-none text-small text-faint">{metrics}</span>
				<span class={size}>Runs finished overnight</span>
			</div>
		{/each}
		<p class="font-reading text-body text-subtle">
			Geist, for reading: notes, descriptions and documentation.
		</p>
	</section>
</div>
