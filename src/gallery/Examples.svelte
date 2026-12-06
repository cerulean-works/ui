<script lang="ts">
	import type { Component } from 'svelte';
	import CopyCode from './CopyCode.svelte';

	/**
	 * A page's examples: each `NN-name.example.svelte` beside the page, drawn in a light and a
	 * dark pane with its own source under it. Pass both globs from the page:
	 *
	 *   <Examples
	 *     modules={import.meta.glob('./*.example.svelte', { eager: true })}
	 *     sources={import.meta.glob('./*.example.svelte', { eager: true, query: '?raw', import: 'default' })}
	 *   />
	 */
	interface Props {
		modules: Record<string, unknown>;
		sources: Record<string, unknown>;
		/** Dense pages (a table) stack the two panes instead of placing them side by side. */
		stacked?: boolean;
	}

	let { modules, sources, stacked = false }: Props = $props();

	const examples = $derived(
		Object.keys(modules)
			.sort()
			.map((path) => ({
				path,
				title: (path.match(/\d*-?([^/]+)\.example\.svelte$/)?.[1] ?? path)
					.replace(/-/g, ' ')
					.replace(/^./, (c) => c.toUpperCase()),
				Example: (modules[path] as { default: Component }).default,
				source: String(sources[path] ?? '')
			}))
	);
</script>

<div class="grid gap-10">
	{#each examples as { path, title, Example, source } (path)}
		<section class="grid gap-3">
			<h2 class="text-large font-medium">{title}</h2>
			<div class={['grid overflow-hidden rounded-lg border', stacked ? '' : 'lg:grid-cols-2']}>
				{#each ['light', 'dark'] as mode (mode)}
					<div
						class={[
							mode,
							'bg-background p-6 text-foreground',
							stacked
								? 'not-last:border-b'
								: 'not-last:border-b lg:not-last:border-r lg:not-last:border-b-0'
						]}
						data-mode={mode}
					>
						<Example />
					</div>
				{/each}
			</div>
			<CopyCode code={source} />
		</section>
	{/each}
</div>
