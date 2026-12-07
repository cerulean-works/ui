<script lang="ts">
	import { Popover } from '@cerulean-works/ui';
</script>

<Popover.Root>
	<Popover.Trigger variant="ghost" size="sm" icon="server">nchc-login-2</Popover.Trigger>
	<Popover.Content class="w-60" side="bottom" align="start">
		<dl class="grid grid-cols-[6rem_1fr] gap-y-1">
			<dt class="text-muted-foreground">Queue</dt>
			<dd>14 pending</dd>
			<dt class="text-muted-foreground">Free GPUs</dt>
			<dd>22 of 256</dd>
			<dt class="text-muted-foreground">Checked</dt>
			<dd>40 s ago</dd>
		</dl>
	</Popover.Content>
</Popover.Root>
