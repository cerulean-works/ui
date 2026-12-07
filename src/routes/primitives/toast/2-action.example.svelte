<script lang="ts">
	import { Button, toast } from '@cerulean-works/ui';

	function archive() {
		toast('Archived 3 runs', {
			action: { label: 'Undo', onClick: () => toast('Restored 3 runs') }
		});
	}
</script>

<Button icon="archive" onclick={archive}>Archive selected</Button>
