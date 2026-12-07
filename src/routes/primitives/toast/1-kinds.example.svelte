<script lang="ts">
	import { Button, toast } from '@cerulean-works/ui';

	function queue() {
		const done = new Promise((resolve) => setTimeout(resolve, 1500));
		toast.promise(done, { loading: 'Queueing sweep-18', success: 'sweep-18 queued' });
	}
</script>

<div class="flex flex-wrap gap-2">
	<Button onclick={() => toast('Copied run ID')}>Default</Button>
	<Button onclick={() => toast.success('Run sweep-17 finished')}>Success</Button>
	<Button
		onclick={() =>
			toast.error('Could not reach the cluster', { description: 'nchc-login-2 timed out' })}
	>
		Error
	</Button>
	<Button onclick={() => toast.warning('80% of the monthly budget used')}>Warning</Button>
	<Button onclick={() => toast.info('2 nodes are preempting')}>Info</Button>
	<Button onclick={queue}>Promise</Button>
</div>
