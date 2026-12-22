<script lang="ts">
	import Properties from '../properties/Properties.svelte';
	import Property from '../properties/Property.svelte';
	import DetailPaneToggle from './DetailPaneToggle.svelte';
	import DetailSplit from './DetailSplit.svelte';
</script>

<div class="flex h-[600px] w-full flex-col">
	<div class="flex h-11 items-center"><DetailPaneToggle /><input aria-label="Note" /></div>
	<DetailSplit>
		<p data-testid="content">The run's charts</p>
		{#snippet pane()}
			<Properties label="Run">
				<Property label="State" value="Running" />
				<Property label="Owner" value="bert" />
				<button data-testid="in-pane">Edit</button>
			</Properties>
		{/snippet}
	</DetailSplit>
</div>
