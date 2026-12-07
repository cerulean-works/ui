<script lang="ts">
	import { Meter } from '@cerulean-works/ui';
</script>

<div class="grid w-64 gap-4 rounded-lg border bg-card p-3">
	<Meter label="GPUs" value={213} max={256} />
	<Meter label="Memory" value={88.2} max={126} unit="GB" />
	<Meter label="Credits" value={18_420} max={40_000} unit="NTD" />
</div>
