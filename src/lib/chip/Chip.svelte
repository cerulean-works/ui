<script lang="ts" module>
	export interface ChipProps {
		/** The chip's text: a tag, a filter value, a dtype. */
		label: string;
		/**
		 * Quieter text after the label, such as a project's name after its code. It is cut when
		 * the chip is short of room; the label then stays whole.
		 */
		detail?: string;
		/**
		 * A small colour dot before the text: `true` for the label's own stable colour (a tag is
		 * the same colour everywhere), or any CSS colour, such as `var(--series-3)`.
		 */
		dot?: boolean | string;
		/** Shows a remove button, named "Remove {label}" (with the detail after it, when given). */
		onremove?: () => void;
		/** Monospace, for machine names: a dtype, a hash. */
		mono?: boolean;
		class?: string;
	}
</script>

<script lang="ts">
	import { nameColor } from '../avatar/name.js';
	import { hint } from '../hint/hint.svelte.js';
	import Icon from '../icon/Icon.svelte';
	import { cn } from '../utils/index.js';
	import { words } from '../words/index.js';

	let {
		label,
		detail,
		dot = false,
		onremove,
		mono = false,
		class: className
	}: ChipProps = $props();

	const color = $derived(dot === true ? nameColor(label) : dot || null);
	const removeName = $derived(words().removeNamed(detail ? `${label} ${detail}` : label));
</script>

<!--
	@component
	A small label: a tag, a filter in use. Neutral, with an optional colour dot (Linear's labels)
	and remove button.

	```svelte
	<Chip label="baseline" dot />
	<Chip label="bf16" mono />
	<Chip label="ACD115198" detail="Foundation models" />
	<Chip label={tag} dot onremove={() => removeTag(tag)} />
	```
-->
<span
	data-slot="chip"
	class={cn(
		'inline-flex h-6 max-w-full min-w-0 flex-none items-center gap-1.5 rounded-full border',
		'pl-2 text-small text-foreground',
		onremove ? 'pr-0.5' : 'pr-2',
		className
	)}
>
	{#if color}
		<span class="size-1.5 flex-none rounded-full" style:background={color} aria-hidden="true"
		></span>
	{/if}
	<span class={[detail ? 'flex-none' : 'truncate', mono && 'font-mono']}>{label}</span>
	{#if detail}
		<span class="min-w-0 truncate text-muted-foreground">{detail}</span>
	{/if}
	{#if onremove}
		<button
			type="button"
			class="grid size-5 flex-none place-items-center rounded-full text-muted-foreground hover:bg-muted hover:text-foreground"
			aria-label={removeName}
			{@attach hint(removeName)}
			onclick={onremove}
		>
			<Icon name="x" size="xs" />
		</button>
	{/if}
</span>
