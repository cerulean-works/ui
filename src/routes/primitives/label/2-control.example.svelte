<script lang="ts">
	import { Checkbox, Label, Switch } from '@cerulean/ui';
</script>

<div class="grid gap-3">
	<Label><Checkbox checked /> Show archived runs</Label>
	<Label><Switch /> Email me when a run fails</Label>
	<Label><Checkbox disabled /> Pin to project home</Label>
</div>
