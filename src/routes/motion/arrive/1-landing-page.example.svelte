<script lang="ts">
	import { Button, StatTile } from '@cerulean-works/ui';

	// Re-keyed to replay the arrival; a page plays it once, on its first load.
	let take = $state(0);
</script>

<div class="grid gap-3">
	<Button class="w-fit" onclick={() => take++}>Replay</Button>
	{#key take}
		<div class="grid gap-3" data-arriving>
			<h3 class="animate-arrive text-title" style="--arrive-delay: 180ms; --arrive-duration: 500ms">
				Good evening
			</h3>
			<div class="grid grid-cols-3 gap-3">
				<StatTile title="Budget spent" value="62%" meter={0.62} arrive={1} />
				<StatTile title="Credits left" value={1204880} unit="NTD" meter={0.42} arrive={2} />
				<StatTile title="GPUs in use" value={213} total={256} meter={0.83} arrive={3} />
			</div>
		</div>
	{/key}
</div>
