<script lang="ts" module>
	import type { HTMLInputAttributes, HTMLInputTypeAttribute } from 'svelte/elements';
	import type { WithElementRef } from '../utils/index.js';
	import type { IconName } from '../icon/icons.js';

	/** The look Input and Textarea share: a bordered field, muted while read-only. */
	export const fieldClass = [
		'w-full min-w-0 rounded-md border border-input bg-background px-2.5 text-body text-foreground',
		'transition-colors placeholder:text-faint',
		'read-only:bg-muted read-only:text-muted-foreground focus-visible:read-only:text-foreground',
		'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-50',
		'aria-invalid:border-destructive'
	];

	export type InputProps = WithElementRef<
		Omit<HTMLInputAttributes, 'type' | 'files'> &
			(
				| {
						/** A file picker; bind `files` to read the choice. */
						type: 'file';
						files?: FileList;
				  }
				| { type?: Exclude<HTMLInputTypeAttribute, 'file'>; files?: undefined }
			),
		HTMLInputElement
	> & {
		/**
		 * A leading icon inside the field: `search` for a filter. The field then sits in a wrapper
		 * as wide as its row; `class` still styles the field, so size it from its parent.
		 */
		icon?: IconName;
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import Icon from '../icon/Icon.svelte';

	let {
		ref = $bindable(null),
		value = $bindable(),
		files = $bindable(),
		type,
		icon,
		class: className,
		...rest
	}: InputProps = $props();
</script>

<!--
	@component
	A 32px text field. Mark a wrong value with `aria-invalid` and say why beside it.

	```svelte
	<Input bind:value={name} placeholder="Run name" />
	<Input bind:value={budget} type="number" aria-invalid={budget < 0} />
	<Input bind:value={query} icon="search" placeholder="Filter people" />
	```
-->
{#if type === 'file'}
	<input
		bind:this={ref}
		data-slot="input"
		type="file"
		class={cn(
			fieldClass,
			'h-8 py-1 text-muted-foreground',
			'file:mr-2 file:h-6 file:border-0 file:bg-transparent file:text-small file:font-medium file:text-foreground',
			className
		)}
		bind:files
		bind:value
		{...rest}
	/>
{:else if icon}
	<!-- The icon sits in the field's padding; a click on it lands on the field. -->
	<span class="relative flex w-full min-w-0 items-center">
		<Icon
			name={icon}
			size="sm"
			class="pointer-events-none absolute left-2.5 text-muted-foreground"
		/>
		<input
			bind:this={ref}
			data-slot="input"
			{type}
			class={cn(fieldClass, 'h-8 py-1 pl-8', className)}
			bind:value
			{...rest}
		/>
	</span>
{:else}
	<input
		bind:this={ref}
		data-slot="input"
		{type}
		class={cn(fieldClass, 'h-8 py-1', className)}
		bind:value
		{...rest}
	/>
{/if}
