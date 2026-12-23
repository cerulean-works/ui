<script lang="ts" module>
	import type { AutoSave } from './saving.svelte.js';

	export interface SavedTickProps {
		saving: AutoSave;
		/** It is being sent: a spinner. */
		pending?: boolean;
		/** Inside a text field's right end (its parent `relative`), so the field keeps its width. */
		overlay?: boolean;
	}
</script>

<script lang="ts">
	import Icon from '../icon/Icon.svelte';
	import { words } from '../words/index.js';

	let { saving, pending = false, overlay = false }: SavedTickProps = $props();
</script>

<!--
	@component
	Beside a setting that saves by itself: a spinner while it's sent, then a quiet tick.

	```svelte
	<script>
		const saving = new AutoSave();
	</script>
	<Input bind:value={name} onblur={(e) => saving.save(e.currentTarget.form, name !== saved)} />
	<SavedTick {saving} pending={sending} />
	```
-->
<span
	data-slot="saved-tick"
	class={[
		'inline-flex h-5 flex-none items-center gap-1 text-small text-muted-foreground',
		overlay ? 'pointer-events-none absolute top-1/2 right-2.5 -translate-y-1/2' : 'min-w-14'
	]}
	role="status"
	aria-live="polite"
>
	{#if pending}
		<Icon name="loader-circle" size="sm" class="animate-spin" aria-label={words().saving} />
	{:else if saving.shown}
		<Icon name="check" size="sm" /> {words().saved}
	{/if}
</span>
