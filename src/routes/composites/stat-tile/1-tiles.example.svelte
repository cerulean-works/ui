<script lang="ts">
	import { StatTile } from '@cerulean-works/ui';
</script>

<div class="grid grid-cols-2 gap-3">
	<StatTile title="NTD credits left" value={1204880} unit="NTD" meter={0.42} />
	<StatTile title="GPUs in use" value={213} total={256} unit="GPUs" meter={213 / 256} />
	<StatTile title="Records today" value="4.2M" delta="+12%" />
	<StatTile
		title="Budget left this month"
		value="NT$1,800"
		total="NT$20,000"
		meter={0.91}
		tone="warn"
	/>
</div>
