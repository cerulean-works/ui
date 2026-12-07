<script lang="ts">
	import { Button, Page, Property, Properties, Section, StateMark } from '@cerulean-works/ui';
</script>

<div class="flex h-80 flex-col overflow-hidden rounded-lg border">
	<Page
		title="sweep-17-lr3e-4"
		breadcrumbs={[
			{ label: 'cerulean', href: '#' },
			{ label: 'llama-3-8b-sft', href: '#' }
		]}
		width="narrow"
	>
		{#snippet badges()}<StateMark state="running" />{/snippet}
		{#snippet actions()}
			<Button variant="quiet" size="bar" icon="pause">Pause</Button>
			<Button variant="quiet" size="icon-bar" icon="ellipsis" aria-label="More" />
		{/snippet}
		<Section title="Details">
			<Properties>
				<Property label="Owner" value="Andrew Kuo" />
				<Property label="GPUs" value={8} />
				<Property label="Started" value="2 hours ago" />
			</Properties>
		</Section>
	</Page>
</div>
