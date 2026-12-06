<script lang="ts" module>
	import type { IconProps as LucideProps } from '@lucide/svelte';
	import { icons, type IconName } from './icons.js';

	/** Pixel size and stroke width for each size: thinner strokes as icons grow. */
	const SIZES = {
		xs: [12, 2],
		sm: [14, 1.75],
		md: [16, 1.75],
		lg: [20, 1.5]
	} as const;

	export type IconSize = keyof typeof SIZES;

	export interface IconProps extends Omit<
		LucideProps,
		'name' | 'size' | 'strokeWidth' | 'absoluteStrokeWidth' | 'color'
	> {
		/** The icon, by its Lucide name; only the curated set (`icons.ts`). */
		name: IconName;
		/** `xs` 12px, `sm` 14px, `md` 16px (default), `lg` 20px. */
		size?: IconSize;
	}
</script>

<script lang="ts">
	let { name, size = 'md', class: className, ...rest }: IconProps = $props();

	const Glyph = $derived(icons[name]);
	const [px, stroke] = $derived(SIZES[size]);
</script>

<!--
	@component
	One curated Lucide icon at a fixed size and stroke. Decorative unless given an `aria-label`.

	```svelte
	<Icon name="search" size="sm" />
	```
-->
<Glyph
	size={px}
	strokeWidth={stroke}
	class={['shrink-0', className]}
	aria-hidden={rest['aria-label'] ? undefined : 'true'}
	data-icon={name}
	{...rest}
/>
