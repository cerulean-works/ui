<script lang="ts" module>
	export type AvatarSize = 'xs' | 'sm' | 'md';

	export interface AvatarProps {
		/** The person's (or org's) name: their initials, colour and accessible name. */
		name: string;
		/** Their picture; initials without one, or if it fails to load. */
		src?: string | null;
		/** `xs` 16px (in a line of text), `sm` 20px (rows, pickers; default), `md` 28px. */
		size?: AvatarSize;
		/** Hidden from screen readers when the name is written beside it (default `false`). */
		decorative?: boolean;
		class?: string;
	}

	// One initial below 28px: two don't fit at the smallest size of the type scale.
	const SIZES: Record<AvatarSize, string> = {
		xs: 'size-4 text-micro',
		sm: 'size-5 text-micro',
		md: 'size-7 text-micro'
	};
</script>

<script lang="ts">
	import { cn } from '../utils/index.js';
	import { initials, nameColor } from './name.js';

	let {
		name,
		src = null,
		size = 'sm',
		decorative = false,
		class: className
	}: AvatarProps = $props();

	// Remembers which picture failed, so a new one is tried again.
	let broken = $state<string | null>(null);
	const shown = $derived(src && src !== broken ? src : null);
	const letters = $derived(size === 'md' ? initials(name) : [...initials(name)][0]);
</script>

<!--
	@component
	A person as a round picture, or their initials on a colour that stays theirs everywhere.

	```svelte
	<Avatar name="Andrew Kuo" />
	<Avatar name={user.name} src={user.avatarUrl} size="md" />
	```
-->
<!-- The colour is for the initials only: under a picture it shows as a hairline at the edge. -->
<span
	data-slot="avatar"
	class={cn(
		'inline-grid flex-none place-items-center overflow-hidden rounded-full leading-none font-medium text-white select-none',
		SIZES[size],
		className
	)}
	style:background={shown ? undefined : nameColor(name)}
	role={decorative ? undefined : 'img'}
	aria-label={decorative ? undefined : name}
	aria-hidden={decorative || undefined}
>
	{#if shown}
		<img
			src={shown}
			alt=""
			class="size-full object-cover"
			decoding="async"
			onerror={() => (broken = shown)}
		/>
	{:else}
		{letters}
	{/if}
</span>
