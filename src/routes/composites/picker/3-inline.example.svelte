<script lang="ts">
	import { Picker, type PickerItem } from '@cerulean-works/ui';

	const items: PickerItem[] = [
		{ value: 'state', label: 'State', icon: 'circle-dot' },
		{ value: 'owner', label: 'Owner', icon: 'user' },
		{ value: 'gpus', label: 'GPUs', icon: 'server' },
		{ value: 'runtime', label: 'Runtime', icon: 'timer' },
		{ value: 'tags', label: 'Tags', icon: 'tag' },
		{ value: 'created', label: 'Created', icon: 'calendar' }
	];
	let columns = $state(['state', 'owner', 'runtime']);
</script>

<Picker bind:value={columns} label="Columns" {items} inline class="max-w-64" />
