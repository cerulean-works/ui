<script lang="ts">
	import { SvelteSet } from 'svelte/reactivity';
	import {
		Button,
		CommandPalette,
		PaletteController,
		setPalette,
		type CommandItem,
		type Level
	} from '@cerulean-works/ui';

	const known = new SvelteSet(['baseline', 'ablation', 'long-context', 'paper', 'rerun']);
	const tags = new SvelteSet(['baseline']);
	let filter = $state<string | null>(null);

	const palette = setPalette(new PaletteController());

	const flip = (tag: string) => (tags.has(tag) ? tags.delete(tag) : tags.add(tag));

	/** Ticks stay open for the next; typing a new name offers to create it. */
	const tagging: Level = {
		id: 'tags:lr-sweep-17',
		label: 'Tag lr-sweep-17',
		checklist: true,
		items: (query) => [
			...[...known].map((tag): CommandItem => ({
				id: tag,
				label: tag,
				group: 'Tags',
				checked: tags.has(tag),
				toggle: () => flip(tag)
			})),
			{
				id: 'create',
				label: `Create “${query}”`,
				group: 'Tags',
				create: true,
				toggle: () => (known.add(query), flip(query))
			}
		]
	};

	/** A value, not a search: Tab flips the way it applies. */
	const loss: Level = {
		id: 'filter:loss',
		label: 'Loss',
		input: {
			ops: ['≤', '≥'],
			placeholder: 'A value, like 2.31',
			apply: (text, op) => {
				const value = Number(text);
				if (Number.isNaN(value)) return false;
				filter = `Loss ${op ? '≥' : '≤'} ${value}`;
			}
		}
	};
</script>

<CommandPalette />

<div class="grid gap-3">
	<div class="flex flex-wrap gap-2">
		<Button icon="tag" onclick={() => palette.show(tagging)}>Tag</Button>
		<Button icon="list-filter" onclick={() => palette.show(loss)}>Filter by loss</Button>
	</div>
	<p class="text-small text-muted-foreground">
		lr-sweep-17: <span class="text-foreground">{[...tags].join(', ') || 'no tags'}</span>, filter
		<span class="text-foreground">{filter ?? 'none'}</span>
	</p>
</div>
