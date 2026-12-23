<script lang="ts">
	import { Chip } from '@cerulean-works/ui';

	let tags = $state(['baseline', 'long-context', 'sweep', 'dpo']);
</script>

<div class="grid gap-3">
	<div class="flex flex-wrap gap-1.5">
		{#each tags as tag (tag)}
			<Chip label={tag} dot onremove={() => (tags = tags.filter((t) => t !== tag))} />
		{/each}
	</div>
	<div class="flex flex-wrap gap-1.5">
		<Chip label="bf16" mono />
		<Chip label="8 × H100" />
		<Chip label="queued" dot="var(--state-preempting)" />
	</div>
	<div class="flex flex-wrap gap-1.5">
		<Chip label="Account ACD115198" detail="Foundation models" onremove={() => {}} />
		<Chip label="Account ACD121405" detail="特殊架構模型預訓練與後訓練評估計畫" class="max-w-64" />
	</div>
</div>
