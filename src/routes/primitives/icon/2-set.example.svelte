<script lang="ts">
	import { Icon, icons, type IconName } from '@cerulean-works/ui';

	const names = Object.keys(icons) as IconName[];
</script>

<div class="grid grid-cols-[repeat(auto-fill,minmax(2rem,1fr))] gap-2 text-subtle">
	{#each names as name (name)}
		<span class="grid size-8 place-items-center rounded-md hover:bg-muted" title={name}>
			<Icon {name} />
		</span>
	{/each}
</div>
