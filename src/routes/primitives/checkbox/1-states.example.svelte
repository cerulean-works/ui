<script lang="ts">
	import { Checkbox } from '@cerulean-works/ui';
</script>

<div class="flex items-center gap-4">
	<Checkbox aria-label="Unchecked" />
	<Checkbox checked aria-label="Checked" />
	<Checkbox indeterminate aria-label="Partly checked" />
	<Checkbox disabled aria-label="Disabled" />
	<Checkbox checked disabled aria-label="Checked and disabled" />
	<Checkbox aria-invalid="true" aria-label="Invalid" />
</div>
