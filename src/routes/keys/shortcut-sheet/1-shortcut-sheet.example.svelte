<script lang="ts">
	import {
		Button,
		KeyboardLayer,
		Keymap,
		Keys,
		ShortcutSheet,
		setKeymap
	} from '@cerulean-works/ui';

	let open = $state(false);

	setKeymap(
		new Keymap({
			navigate: () => {},
			places: [
				{ id: 'home', label: 'Home', href: '/acme', key: 'G H' },
				{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R' },
				{ id: 'evals', label: 'Evals', href: '/acme/evals', key: 'G E' },
				{ id: 'settings', label: 'Settings', href: '/acme/settings', key: 'G ,' }
			],
			shortcuts: [
				{ id: 'sidebar', label: 'Hide or show the sidebar', keys: '[', run: () => {} },
				{ id: 'next', label: 'Next row', keys: 'J', group: 'Lists' },
				{ id: 'previous', label: 'Previous row', keys: 'K', group: 'Lists' },
				{ id: 'select', label: 'Select the row', keys: 'X', group: 'Lists' },
				{ id: 'new-run', label: 'New run', keys: 'N', group: 'Runs', run: () => {} },
				{ id: 'filter', label: 'Filter runs', keys: 'F', group: 'Runs', run: () => {} },
				{ id: 'sort', label: 'Sort runs', keys: '⇧ S', group: 'Runs', run: () => {} }
			]
		})
	);
</script>

<KeyboardLayer onsheet={() => (open = true)} />
<ShortcutSheet bind:open />

<Button icon="circle-question-mark" onclick={() => (open = true)}>
	Keyboard shortcuts <Keys keys="?" />
</Button>
