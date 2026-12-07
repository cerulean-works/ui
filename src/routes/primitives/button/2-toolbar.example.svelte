<script lang="ts">
	import { Button, hint } from '@cerulean-works/ui';

	let grouped = $state(true);
</script>

<div class="flex h-9 items-center gap-1 border-b border-divider">
	<Button variant="quiet" size="bar" icon="list-filter">Filter</Button>
	<Button
		variant={grouped ? 'quiet-on' : 'quiet'}
		size="bar"
		icon="rows-2"
		onclick={() => (grouped = !grouped)}
	>
		Group
	</Button>
	<Button
		class="ml-auto"
		variant="quiet"
		size="icon-bar"
		icon="settings"
		{@attach hint('View settings')}
	/>
</div>
