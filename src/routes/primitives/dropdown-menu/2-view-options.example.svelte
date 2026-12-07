<script lang="ts">
	import { DropdownMenu } from '@cerulean-works/ui';

	let sort = $state('created');
	let showArchived = $state(false);
	let showForks = $state(true);
</script>

<DropdownMenu.Root>
	<DropdownMenu.Trigger variant="quiet" size="bar" icon="sliders-horizontal">
		View
	</DropdownMenu.Trigger>
	<DropdownMenu.Content>
		<DropdownMenu.RadioGroup bind:value={sort}>
			<DropdownMenu.GroupHeading>Sort by</DropdownMenu.GroupHeading>
			<DropdownMenu.RadioItem value="created">Created</DropdownMenu.RadioItem>
			<DropdownMenu.RadioItem value="name">Name</DropdownMenu.RadioItem>
			<DropdownMenu.RadioItem value="cost">Cost</DropdownMenu.RadioItem>
		</DropdownMenu.RadioGroup>
		<DropdownMenu.Separator />
		<DropdownMenu.Group>
			<DropdownMenu.GroupHeading>Show</DropdownMenu.GroupHeading>
			<DropdownMenu.CheckboxItem bind:checked={showArchived}>
				Archived runs
			</DropdownMenu.CheckboxItem>
			<DropdownMenu.CheckboxItem bind:checked={showForks}>Forks</DropdownMenu.CheckboxItem>
		</DropdownMenu.Group>
	</DropdownMenu.Content>
</DropdownMenu.Root>
