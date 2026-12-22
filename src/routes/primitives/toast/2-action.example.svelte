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
	<!-- Off when none are left, by aria-disabled: a disabled button would drop the focus it holds. -->
	<Button aria-disabled={!archived.length} onclick={archive}>
		{archived.length ? `Archive ${archived.length} runs` : 'Archive runs'}
	</Button>
	<span class="text-muted-foreground">{archived.length ? archived.join(', ') : 'None left'}</span>
</div>
