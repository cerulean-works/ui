<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';
	import Button from './Button.svelte';
</script>

<Button size="icon-bar" variant="quiet" icon="settings" aria-label="Settings" />
<Button
	size="icon-bar"
	variant="quiet"
	icon="plus"
	aria-label="New run"
	{@attach hint('New run  N')}
/>
