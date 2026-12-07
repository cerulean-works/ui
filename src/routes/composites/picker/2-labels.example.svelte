<script lang="ts">
	import { nameColor, Picker, type PickerItem } from '@cerulean-works/ui';

	let items = $state<PickerItem[]>(
		['baseline', 'long-context', 'sweep', 'dpo', 'ablation', 'release'].map((tag) => ({
			value: tag,
			label: tag,
			color: nameColor(tag)
		}))
	);
	let tags = $state(['sweep', 'baseline']);

	function addTag(tag: string) {
		items.push({ value: tag, label: tag, color: nameColor(tag) });
		tags = [...tags, tag];
	}
</script>

<Picker bind:value={tags} label="Tags" {items} oncreate={addTag} variant="quiet" size="bar" />
