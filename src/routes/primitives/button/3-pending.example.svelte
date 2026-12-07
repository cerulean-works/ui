<script lang="ts">
	import { Button } from '@cerulean-works/ui';

	let saving = $state(false);

	function save() {
		saving = true;
		setTimeout(() => (saving = false), 1500);
	}
</script>

<div class="flex items-center gap-2">
	<Button variant="primary" icon="check" pending={saving} onclick={save}>Save</Button>
	<Button size="sm" pending>Loading</Button>
</div>
