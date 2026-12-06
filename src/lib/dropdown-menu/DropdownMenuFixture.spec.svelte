<script lang="ts">
	import * as DropdownMenu from './index.js';
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger>Actions</DropdownMenu.Trigger>
	<DropdownMenu.Content>
		<DropdownMenu.Item icon="pencil" shortcut="R">Rename</DropdownMenu.Item>
		<DropdownMenu.Item icon="copy">Copy run ID</DropdownMenu.Item>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger icon="folder-input">Move to</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				<DropdownMenu.Item>baselines</DropdownMenu.Item>
				<DropdownMenu.Item>qwen-evals</DropdownMenu.Item>
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Item variant="destructive">Delete</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
