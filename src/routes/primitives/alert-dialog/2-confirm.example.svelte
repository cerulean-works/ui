<script lang="ts">
	import { AlertDialog } from '@cerulean-works/ui';

	let open = $state(false);
</script>

<AlertDialog.Root bind:open>
	<AlertDialog.Trigger icon="pause">Pause crawl</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header>
			<AlertDialog.Title>Pause crawl news-tw?</AlertDialog.Title>
			<AlertDialog.Description>38 sites stop at their next checkpoint.</AlertDialog.Description>
		</AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Keep running</AlertDialog.Cancel>
			<AlertDialog.Action onclick={() => (open = false)}>Pause</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
