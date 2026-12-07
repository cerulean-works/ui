<script lang="ts">
	import { Avatar, Chip, CopyButton, Properties, Property, StateMark } from '@cerulean-works/ui';
</script>

<div class="max-w-xs">
	<Properties label="Run">
		<Property label="State"><StateMark state="running" /></Property>
		<Property label="Owner">
			<Avatar name="Andrew Kuo" size="xs" decorative />Andrew Kuo
		</Property>
		<Property label="GPUs" value="8 × H100" />
		<Property label="Tags"><Chip label="baseline" dot /><Chip label="sweep" dot /></Property>
	</Properties>
	<Properties label="Source">
		<Property label="Commit" mono>
			3f9c2ab<CopyButton text="3f9c2ab" label="Copy commit" size="icon-xs" />
		</Property>
		<Property label="Dataset" value="tulu-3-sft-mix" />
		<Property label="Parent" value={null} />
	</Properties>
</div>
