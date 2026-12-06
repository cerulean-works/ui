<script lang="ts" module>
	export interface FormErrorProps {
		/** What went wrong, as a sentence; nothing renders while it is empty. */
		error?: string | null;
		class?: string;
	}
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { sentence } from './sentence.js';

	let { error, class: className }: FormErrorProps = $props();
</script>

<!--
	@component
	The one inline error line, under the fields or above a dialog's buttons. Announced as it
	appears.

	```svelte
	<FormError error={saveError} />
	```
-->
{#if error?.trim()}
	<p
		data-slot="form-error"
		class={cn('text-small break-words text-destructive', className)}
		role="alert"
	>
		{sentence(error)}
	</p>
{/if}
