<script lang="ts">
	import * as AlertDialog from './index.js';
</script>

<AlertDialog.Root>
	<AlertDialog.Trigger>Delete run</AlertDialog.Trigger>
	<AlertDialog.Content>
		<AlertDialog.Header><AlertDialog.Title>Delete run?</AlertDialog.Title></AlertDialog.Header>
		<AlertDialog.Footer>
			<AlertDialog.Cancel>Keep run</AlertDialog.Cancel>
			<AlertDialog.Action variant="destructive">Delete</AlertDialog.Action>
		</AlertDialog.Footer>
	</AlertDialog.Content>
</AlertDialog.Root>
