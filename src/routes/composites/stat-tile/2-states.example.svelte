<script lang="ts">
	import { StatTile } from '@cerulean-works/ui';
</script>

<div class="grid grid-cols-2 gap-3">
	<StatTile title="Bytes today" value="2.1" unit="TB" delta="-8%" href="#" />
	<StatTile title="GPUs over capacity" value={12} unit="over" tone="failed" />
	<StatTile title="Cluster" value={null} unit="GPUs" />
	<StatTile title="NTD credits left" value={null} failed />
</div>
