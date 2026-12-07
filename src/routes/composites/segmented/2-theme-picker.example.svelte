<script lang="ts">
	import { Segmented } from '@cerulean-works/ui';

	let theme = $state<'light' | 'dark' | 'system'>('system');
</script>

<div class="flex flex-wrap items-center gap-3">
	<Segmented
		bind:value={theme}
		label="Appearance"
		options={[
			{ value: 'light', label: 'Light', icon: 'sun' },
			{ value: 'dark', label: 'Dark', icon: 'moon' },
			{ value: 'system', label: 'System', icon: 'monitor' }
		]}
	/>
	<Segmented
		bind:value={theme}
		label="Appearance"
		size="bar"
		iconOnly
		options={[
			{ value: 'light', label: 'Light', icon: 'sun' },
			{ value: 'dark', label: 'Dark', icon: 'moon' },
			{ value: 'system', label: 'System', icon: 'monitor' }
		]}
	/>
</div>
