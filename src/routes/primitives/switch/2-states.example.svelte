<script lang="ts">
	import { Switch } from '@cerulean-works/ui';
</script>

<div class="flex items-center gap-4">
	<Switch aria-label="Off" />
	<Switch checked aria-label="On" />
	<Switch disabled aria-label="Off, disabled" />
	<Switch checked disabled aria-label="On, disabled" />
</div>
