<script lang="ts" module>
	import { Label as LabelPrimitive } from 'bits-ui';

	export type LabelProps = LabelPrimitive.RootProps;
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';

	let { ref = $bindable(null), class: className, ...rest }: LabelProps = $props();
</script>

<!--
	@component
	A form label. Above a field it is small and muted; wrapped around a checkbox, switch or radio
	it reads as that control's text, and clicking it toggles the control.

	```svelte
	<Label for="run-name">Name</Label>
	<Input id="run-name" />

	<Label><Checkbox bind:checked={archived} /> Show archived runs</Label>
	```
-->
<LabelPrimitive.Root
	bind:ref
	data-slot="label"
	class={cn(
		'flex items-center gap-2 text-small font-medium text-muted-foreground select-none',
		'has-[[role=checkbox],[role=switch],[role=radio]]:text-body',
		'has-[[role=checkbox],[role=switch],[role=radio]]:font-normal',
		'has-[[role=checkbox],[role=switch],[role=radio]]:text-foreground',
		'peer-disabled:opacity-50 has-disabled:opacity-50',
		className
	)}
	{...rest}
/>
