<script lang="ts" module>
	import type { IconName } from '../icon/icons.js';

	export interface SegmentedOption<V extends string = string> {
		value: V;
		/** The option's text; with `iconOnly`, its accessible name and hint. */
		label: string;
		icon?: IconName;
	}

	export interface SegmentedProps<V extends string = string> {
		/** The chosen option's value. */
		value: V;
		/** The few options, in order. */
		options: readonly SegmentedOption<V>[];
		/** What the choice is about, for screen readers: `Appearance`, `Range`. */
		label: string;
		/** `md` 32px (default); `sm` and `bar` 28px, as Button's: small text, or body text in a bar. */
		size?: 'sm' | 'bar' | 'md';
		/** Icons alone, each option's label as its hint. */
		iconOnly?: boolean;
		disabled?: boolean;
		/** After the choice changes, by click or arrow key. */
		onchange?: (value: V) => void;
		class?: string;
	}

	const HEIGHT = { sm: 'h-7', bar: 'h-7', md: 'h-8' } as const;
	const ITEM = {
		sm: 'text-small px-1.5 gap-1',
		bar: 'text-body px-2 gap-1.5',
		md: 'text-body px-2 gap-1.5'
	} as const;
</script>

<script lang="ts" generics="V extends string">
	import { RadioGroup } from 'bits-ui';
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';

	let {
		value = $bindable(),
		options,
		label,
		size = 'md',
		iconOnly = false,
		disabled = false,
		onchange,
		class: className
	}: SegmentedProps<V> = $props();
</script>

<!--
	@component
	One choice among a few, all in view: a radio group drawn as a segmented control. One tab
	stop; the arrow keys move the choice.

	```svelte
	<Segmented bind:value={range} label="Range" options={[
		{ value: '24h', label: '24h' },
		{ value: '7d', label: '7d' },
		{ value: '30d', label: '30d' }
	]} />
	```
-->
<RadioGroup.Root
	bind:value={() => value, (v) => (value = v as V)}
	onValueChange={(v) => onchange?.(v as V)}
	orientation="horizontal"
	loop
	{disabled}
	aria-label={label}
	data-slot="segmented"
	class={cn(
		'inline-flex w-fit flex-none items-center gap-0.5 rounded-md border p-0.5',
		'data-disabled:opacity-50',
		HEIGHT[size],
		className
	)}
>
	{#each options as option (option.value)}
		<RadioGroup.Item
			value={option.value}
			aria-label={iconOnly ? option.label : undefined}
			class={[
				'inline-flex h-full items-center justify-center rounded-sm whitespace-nowrap',
				'text-muted-foreground transition-colors hover:text-foreground',
				'data-[state=checked]:bg-muted data-[state=checked]:text-foreground',
				'data-disabled:pointer-events-none',
				iconOnly ? 'aspect-square' : ITEM[size]
			]}
			{@attach iconOnly ? hint(option.label) : undefined}
		>
			{#if option.icon}
				<Icon name={option.icon} size={size === 'sm' ? 'xs' : 'sm'} />
			{/if}
			{#if !iconOnly}{option.label}{/if}
		</RadioGroup.Item>
	{/each}
</RadioGroup.Root>
