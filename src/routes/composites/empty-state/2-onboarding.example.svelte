<script lang="ts">
	import { CopyBlock, EmptyState } from '@cerulean-works/ui';
</script>

<EmptyState icon="terminal" title="Log your first run" description="Run this where you train.">
	<CopyBlock text="uv run flock login && uv run flock init" label="Copy command" />
</EmptyState>
