<script lang="ts">
	import {
		DetailPaneToggle,
		DetailSplit,
		PageHeader,
		Properties,
		Property,
		StateMark
	} from '@cerulean-works/ui';
</script>

<div class="flex h-[32rem] flex-col overflow-hidden rounded-lg border">
	<PageHeader title="sweep-17" breadcrumbs={[{ label: 'Runs', href: '/chrome/detail-split' }]}>
		{#snippet actions()}<DetailPaneToggle />{/snippet}
	</PageHeader>
	<DetailSplit>
		<p class="p-5 text-body text-muted-foreground">
			The run's charts and logs. Press <span class="text-foreground">]</span> to hide or show its properties;
			the pane keeps its width as the content takes the room.
		</p>
		{#snippet pane()}
			<Properties label="Run">
				<Property label="State"><StateMark state="running" /></Property>
				<Property label="Owner" value="bert" />
				<Property label="Project" value="pretrain-350m" />
				<Property label="GPUs" value="8 × H100" />
			</Properties>
			<Properties label="Source">
				<Property label="Commit" value="4f2a9c1" mono />
				<Property
					label="Command"
					value="python train.py --config sweep.yaml --seed 17"
					mono
					stack
				/>
			</Properties>
		{/snippet}
		{#snippet summary()}<StateMark state="running" /> bert{/snippet}
	</DetailSplit>
</div>
