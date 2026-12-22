<script lang="ts">
	import { StackBar } from '@cerulean-works/ui';

	const quota = [
		{ label: 'ann', value: 96 },
		{ label: 'bo', value: 64 },
		{ label: 'carol', value: 30 },
		{ label: 'dev', value: 12 }
	];
</script>

<div class="grid max-w-sm gap-4">
	<StackBar parts={quota} label="GPUs by user" />
	<StackBar parts={quota} total={256} label="GPUs by user, of 256" class="h-2" />
</div>
