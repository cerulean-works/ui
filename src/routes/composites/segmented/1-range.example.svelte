<script lang="ts">
	import { Segmented } from '@cerulean-works/ui';

	let range = $state('7d');
</script>

<div class="flex flex-wrap items-center gap-3">
	<Segmented
		bind:value={range}
		label="Range"
		options={[
			{ value: '24h', label: '24h' },
			{ value: '7d', label: '7d' },
			{ value: '30d', label: '30d' }
		]}
	/>
	<Segmented
		bind:value={range}
		label="Range"
		size="sm"
		options={[
			{ value: '24h', label: '24h' },
			{ value: '7d', label: '7d' },
			{ value: '30d', label: '30d' }
		]}
	/>
</div>
