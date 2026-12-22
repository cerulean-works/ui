<script lang="ts">
	import { CopyBlock } from '@cerulean-works/ui';
</script>

<div class="grid gap-3">
	<CopyBlock text="uv run flock eval --suite mmlu --run sweep-17-lr3e-4" label="Copy command" />
	<!-- A key stays on one line (it scrolls): wrapped, a lone character would take a line. -->
	<CopyBlock text="flk_live_9f3a1c7be24d48c0a6e15b7d2f90c3e8a4b6d1f0e7c2a9b5" label="Copy key" />
</div>
