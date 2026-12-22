<script lang="ts">
	import { Button, ConfirmDialog, Label, Select, toast } from '@cerulean-works/ui';

	const roles = [
		{ value: 'admin', label: 'Admin' },
		{ value: 'member', label: 'Member' }
	];

	let open = $state(false);
	let role = $state('');

	/** Stands in for the app's API call: answers with the row it changed. */
	const changeRole = () =>
		new Promise<{ user: string; role: string }>((resolve) =>
			setTimeout(() => resolve({ user: 'ann', role }), 800)
		);
</script>

<Button icon="shield" onclick={() => (open = true)}>Change role</Button>
<ConfirmDialog
	bind:open
	title="Change ann's role?"
	consequences={['Sees every project in acme', 'Invites and removes members']}
	confirmLabel="Change role"
	ready={!!role}
	reason="Role change for ann{role ? ` to ${role}` : ''}"
	onconfirm={changeRole}
	ondone={(row) => toast.success(`${row.user} is now ${row.role}`)}
>
	<div class="grid gap-1.5">
		<Label>Role</Label>
		<Select.Root type="single" bind:value={role} items={roles}>
			<Select.Trigger class="w-40" placeholder="Choose a role" />
			<Select.Content>
				{#each roles as r (r.value)}
					<Select.Item value={r.value} label={r.label} />
				{/each}
			</Select.Content>
		</Select.Root>
	</div>
</ConfirmDialog>
