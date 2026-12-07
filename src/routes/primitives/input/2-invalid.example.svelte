<script lang="ts">
	import { Input, Label } from '@cerulean-works/ui';

	let budget = $state(-200);
</script>

<div class="grid max-w-xs gap-1.5">
	<Label for="input-budget">Monthly budget (NTD)</Label>
	<Input
		id="input-budget"
		type="number"
		bind:value={budget}
		aria-invalid={budget < 0}
		aria-describedby="input-budget-error"
	/>
	{#if budget < 0}
		<p id="input-budget-error" class="text-small text-destructive">A budget can't be negative.</p>
	{/if}
</div>
