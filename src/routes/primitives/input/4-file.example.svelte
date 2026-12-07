<script lang="ts">
	import { Input } from '@cerulean-works/ui';

	let files = $state<FileList>();
</script>

<div class="grid max-w-xs gap-1.5">
	<Input type="file" accept=".jsonl" bind:files />
	<span class="text-small text-muted-foreground">
		{files?.length ? files[0].name : 'No dataset chosen'}
	</span>
</div>
