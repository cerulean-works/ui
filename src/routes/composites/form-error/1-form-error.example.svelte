<script lang="ts">
	import { Button, FormError, Input, Label } from '@cerulean-works/ui';

	let budget = $state(-200);
	const error = $derived(budget < 0 ? 'a budget is zero or more' : null);
</script>

<form class="grid max-w-xs gap-2" onsubmit={(e) => e.preventDefault()}>
	<Label for="budget">Monthly budget (NTD)</Label>
	<Input id="budget" type="number" bind:value={budget} aria-invalid={!!error} />
	<FormError {error} />
	<Button variant="primary" class="justify-self-start" disabled={!!error}>Save</Button>
</form>
