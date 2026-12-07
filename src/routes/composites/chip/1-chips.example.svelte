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
</div>
