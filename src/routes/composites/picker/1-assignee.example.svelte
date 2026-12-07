<script lang="ts">
	import { Picker, type PickerItem } from '@cerulean-works/ui';

	const people: PickerItem[] = [
		{ name: 'Andrew Kuo', email: 'ak@cerulean.works' },
		{ name: 'Wayne Lee', email: 'wayne@cerulean.works' },
		{ name: 'Harry Chang', email: 'harry@cerulean.works' },
		{ name: 'Ada Lovelace', email: 'ada@example.org' }
	].map((p) => ({
		value: p.email,
		label: p.name,
		keywords: [p.email],
		avatar: { name: p.name },
		detail: p.email
	}));

	let owner = $state<string | null>('wayne@cerulean.works');
</script>

<Picker bind:value={owner} label="Owner" items={people} />
