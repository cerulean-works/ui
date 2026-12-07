<script lang="ts">
	import {
		CommandPalette,
		PaletteController,
		setPalette,
		type CommandItem
	} from '@cerulean-works/ui';

	let went = $state<string | null>(null);

	// Home's field: its rows open under it, Recent peeking out on focus.
	const palette = setPalette(
		new PaletteController({
			variant: 'inline',
			navigate: (href) => (went = href),
			placeholder: 'Search runs, projects and pages…'
		})
	);

	const row = (group: string, label: string, detail: string, href: string): CommandItem => ({
		id: label,
		label,
		group,
		detail,
		href,
		icon: group === 'Recent' ? 'clock' : 'folder'
	});

	palette.source({
		id: 'recent',
		order: -1,
		boost: 1.25,
		items: () => [
			row('Recent', 'lr-sweep-17', 'pretrain-350m', '/acme/pretrain-350m/runs/lr-sweep-17'),
			row('Recent', 'sft-seed-3', 'llama-3-8b-sft', '/acme/llama-3-8b-sft/runs/sft-seed-3'),
			row('Recent', 'bank-eval-v5', 'bank-eval', '/acme/bank-eval/runs/bank-eval-v5')
		]
	});
	palette.source({
		id: 'projects',
		items: () => [
			row('Projects', 'pretrain-350m', '64 runs', '/acme/pretrain-350m'),
			row('Projects', 'llama-3-8b-sft', '12 runs', '/acme/llama-3-8b-sft'),
			row('Projects', 'bank-eval', '5 runs', '/acme/bank-eval')
		]
	});
</script>

<div class="grid min-h-80 max-w-xl content-start gap-3 pt-7">
	<CommandPalette>
		{#snippet above()}
			<!-- A band the field's width, tucked behind its top edge. -->
			<div
				class="absolute inset-x-0 bottom-[calc(100%-8px)] flex items-center gap-2 rounded-t-lg bg-muted px-3.5 pt-1.5 pb-3.5 text-small text-muted-foreground"
			>
				<span class="size-1.5 rounded-full bg-state-running"></span>
				2 runs training on nchc-a100
			</div>
		{/snippet}
	</CommandPalette>
	<p class="text-small text-muted-foreground">
		Went to <span class="text-foreground">{went ?? 'nowhere yet'}</span>
	</p>
</div>
