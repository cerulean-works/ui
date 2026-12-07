<script lang="ts">
	import { Avatar } from '@cerulean-works/ui';

	const people = [
		'Andrew Kuo',
		'Wayne Lee',
		'Harry Chang',
		'Ada Lovelace',
		'kdotwei',
		'Grace Hopper'
	];
</script>

<div class="grid gap-3">
	{#each ['xs', 'sm', 'md'] as const as size (size)}
		<div class="flex items-center gap-2">
			{#each people as name (name)}
				<Avatar {name} {size} />
			{/each}
		</div>
	{/each}
</div>
