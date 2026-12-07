<script lang="ts">
	import { Icon, KeyboardLayer, Keymap, Keys, setKeymap } from '@cerulean-works/ui';

	let went = $state<string | null>(null);

	// In an app: `navigate: (href) => goto(href)`, in the root layout.
	const keymap = setKeymap(
		new Keymap({
			navigate: (href) => (went = href),
			places: [
				{ id: 'home', label: 'Home', href: '/acme', key: 'G H', icon: 'house' },
				{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R', icon: 'activity' },
				{ id: 'evals', label: 'Evals', href: '/acme/evals', key: 'G E', icon: 'trophy' },
				{ id: 'datasets', label: 'Datasets', href: '/acme/datasets', key: 'G D', icon: 'database' },
				{ id: 'settings', label: 'Settings', href: '/acme/settings', key: 'G ,', icon: 'settings' }
			]
		})
	);
</script>

<KeyboardLayer />

<div class="grid max-w-64 gap-3">
	<nav class="grid gap-px">
		{#each keymap.places as place (place.id)}
			<span
				class={[
					'flex h-7 items-center gap-2 rounded-md px-2 text-body',
					went === place.href ? 'bg-muted text-foreground' : 'text-subtle'
				]}
			>
				{#if place.icon}<Icon name={place.icon} size="sm" class="text-muted-foreground" />{/if}
				<span class="flex-1">{place.label}</span>
				<Keys keys={keymap.lookup(place.id) ?? ''} />
			</span>
		{/each}
	</nav>
	<p class="text-small text-muted-foreground">
		Press G, then a key: <code class="text-foreground">{went ?? 'nowhere yet'}</code>
	</p>
</div>
