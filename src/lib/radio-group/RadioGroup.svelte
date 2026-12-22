<script lang="ts" module>
	export interface RadioOption {
		value: string;
		label: string;
		/** A line under the label: what choosing it means. */
		description?: string;
		disabled?: boolean;
	}

	export interface RadioGroupProps {
		value?: string;
		options: readonly RadioOption[];
		/** The group's name, for screen readers (its visible label is the field's `Label`). */
		label: string;
		onchange?: (value: string) => void;
		disabled?: boolean;
		class?: string;
	}
</script>

<script lang="ts">
	import { RadioGroup } from 'bits-ui';
	import { cn } from '../utils/index.js';

	let {
		value = $bindable(''),
		options,
		label,
		onchange,
		disabled = false,
		class: className
	}: RadioGroupProps = $props();
	const uid = $props.id();
</script>

<!--
	@component
	One of a few, each said in full (a role, a visibility): more than a Segmented holds, fewer
	than a Select hides. Arrows move the choice, as radios do.

	```svelte
	<RadioGroup bind:value={visibility} label="Visibility" options={[
		{ value: 'private', label: 'Private', description: 'Only members see it' },
		{ value: 'org', label: 'Everyone in acme' }
	]} />
	```
-->
<RadioGroup.Root
	bind:value
	onValueChange={(v) => onchange?.(v)}
	{disabled}
	aria-label={label}
	data-slot="radio-group"
	class={cn('grid gap-2', className)}
>
	{#each options as option (option.value)}
		<div class={['flex items-start gap-2', option.disabled && 'opacity-50']}>
			<RadioGroup.Item
				id="{uid}-{option.value}"
				value={option.value}
				disabled={option.disabled}
				aria-describedby={option.description ? `${uid}-${option.value}-d` : undefined}
				class={[
					'mt-0.5 grid size-4 flex-none place-items-center rounded-full border border-input bg-background',
					'focus-ring disabled:cursor-not-allowed data-[state=checked]:border-primary'
				]}
			>
				{#snippet children({ checked })}
					{#if checked}<span class="size-2 rounded-full bg-primary"></span>{/if}
				{/snippet}
			</RadioGroup.Item>
			<div class="grid gap-0.5">
				<label for="{uid}-{option.value}" class="text-body text-foreground select-none">
					{option.label}
				</label>
				{#if option.description}
					<p id="{uid}-{option.value}-d" class="text-small text-muted-foreground">
						{option.description}
					</p>
				{/if}
			</div>
		</div>
	{/each}
</RadioGroup.Root>
