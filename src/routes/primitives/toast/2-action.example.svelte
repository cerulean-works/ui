<script lang="ts">
	import { Button, toast } from '@cerulean-works/ui';

	let archived = $state(['sweep-15', 'sweep-16', 'sweep-17']);

	function archive() {
		const gone = archived;
		if (!gone.length) return;
		archived = [];
		toast.undo(`Archived ${gone.length} runs`, () => (archived = gone));
	}
</script>

<div class="flex items-center gap-3 text-body">
	<!-- Not disabled when none are left: a disabled button drops the focus it holds. -->
	<Button onclick={archive}>Archive 3 runs</Button>
	<span class="text-muted-foreground">{archived.length ? archived.join(', ') : 'None left'}</span>
</div>
