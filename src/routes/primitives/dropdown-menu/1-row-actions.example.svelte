<script lang="ts">
	import { DropdownMenu } from '@cerulean-works/ui';

	const projects = ['baselines', 'llama-3-8b-sft', 'qwen-evals'];
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger variant="quiet" size="icon-sm" icon="ellipsis" aria-label="Run actions" />
	<DropdownMenu.Content>
		<DropdownMenu.Item icon="pencil" shortcut="R">Rename</DropdownMenu.Item>
		<DropdownMenu.Item icon="copy" shortcut="⌘ C">Copy run ID</DropdownMenu.Item>
		<DropdownMenu.Item icon="git-fork">Fork</DropdownMenu.Item>
		<DropdownMenu.Sub>
			<DropdownMenu.SubTrigger icon="folder-input">Move to</DropdownMenu.SubTrigger>
			<DropdownMenu.SubContent>
				{#each projects as p (p)}
					<DropdownMenu.Item>{p}</DropdownMenu.Item>
				{/each}
				<DropdownMenu.Separator />
				<DropdownMenu.Item icon="folder-plus">New project</DropdownMenu.Item>
			</DropdownMenu.SubContent>
		</DropdownMenu.Sub>
		<DropdownMenu.Item icon="external-link" href="/primitives/dropdown-menu">
			Open in new tab
		</DropdownMenu.Item>
		<DropdownMenu.Separator />
		<DropdownMenu.Item icon="archive" disabled>Archive</DropdownMenu.Item>
		<DropdownMenu.Item icon="trash" variant="destructive" shortcut="⌘ ⌫">Delete</DropdownMenu.Item>
	</DropdownMenu.Content>
</DropdownMenu.Root>
