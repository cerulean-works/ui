<script lang="ts" module>
	import type { HTMLAnchorAttributes, HTMLButtonAttributes } from 'svelte/elements';
	import type { VariantProps } from 'tailwind-variants';
	import Icon from '../icon/Icon.svelte';
	import type { IconName } from '../icon/icons.js';
	import { cn, tv, type WithElementRef } from '../utils/index.js';

	export const buttonVariants = tv({
		base: [
			'group/button inline-flex shrink-0 items-center justify-center rounded-md border border-transparent',
			'font-medium whitespace-nowrap select-none outline-none transition-colors',
			'disabled:pointer-events-none disabled:opacity-50 aria-disabled:pointer-events-none aria-disabled:opacity-50',
			'aria-invalid:border-destructive [&_svg]:pointer-events-none'
		],
		variants: {
			variant: {
				primary: 'bg-primary text-primary-foreground hover:bg-primary/85',
				outline:
					'border-border bg-background hover:bg-muted aria-expanded:bg-muted dark:bg-muted/40 dark:hover:bg-muted',
				secondary: 'bg-secondary text-secondary-foreground hover:bg-secondary/70',
				ghost: 'hover:bg-muted aria-expanded:bg-muted',
				destructive: 'bg-destructive/10 text-destructive hover:bg-destructive/20',
				link: 'h-auto! p-0! text-link underline-offset-4 hover:underline',
				// Toolbar and header controls (Linear's): borderless, text a step under the ink,
				// icons muted, filled only while hovered or open.
				quiet: [
					'font-normal text-subtle [&_svg]:text-muted-foreground',
					'hover:bg-muted hover:text-foreground hover:[&_svg]:text-foreground',
					'aria-expanded:bg-muted aria-expanded:text-foreground'
				],
				// A quiet control that is on (a filter in use, a view chosen).
				'quiet-on':
					'bg-muted font-normal text-foreground hover:bg-[color-mix(in_oklch,var(--muted),var(--foreground)_6%)]'
			},
			size: {
				xs: 'h-6 gap-1 rounded-sm px-1.5 text-small',
				sm: 'h-7 gap-1 px-2 text-small',
				md: 'h-8 gap-1.5 px-2.5 text-body',
				lg: 'h-9 gap-2 px-3 text-body',
				// A 28px control in a 36px view bar.
				bar: 'h-7 gap-1.5 px-2 text-body',
				'icon-xs': 'size-6 rounded-sm',
				'icon-sm': 'size-7',
				icon: 'size-8',
				'icon-bar': 'size-7'
			}
		},
		defaultVariants: { variant: 'outline', size: 'md' }
	});

	export type ButtonVariant = VariantProps<typeof buttonVariants>['variant'];
	export type ButtonSize = VariantProps<typeof buttonVariants>['size'];

	export type ButtonProps = WithElementRef<HTMLButtonAttributes> &
		WithElementRef<HTMLAnchorAttributes> & {
			/** Default `outline`. `primary` once per view, for its main action. */
			variant?: ButtonVariant;
			/** Default `md` (32px). `bar` and `icon-bar` are 28px, for toolbars. */
			size?: ButtonSize;
			/** A leading icon. */
			icon?: IconName;
			/**
			 * Waiting on what it started: disabled, with a spinner in the leading icon's place. The
			 * label stays, so the button keeps its width.
			 */
			pending?: boolean;
		};
</script>

<script lang="ts">
	let {
		class: className,
		variant = 'outline',
		size = 'md',
		icon,
		pending = false,
		ref = $bindable(null),
		href,
		type = 'button',
		disabled,
		children,
		...rest
	}: ButtonProps = $props();

	const iconSize = $derived(
		size === 'xs' || size === 'icon-xs' ? 'xs' : size === 'lg' ? 'md' : 'sm'
	);
	const lead = $derived(pending ? 'loader-circle' : icon);
</script>

<!--
	@component
	A button, or a link styled as one when given `href`.

	```svelte
	<Button variant="primary" icon="plus" onclick={create}>New run</Button>
	<Button size="icon-bar" variant="quiet" icon="settings" {@attach hint('Settings')} />
	```
-->
{#snippet body()}
	{#if lead}
		<Icon name={lead} size={iconSize} class={pending ? 'animate-spin' : undefined} />
	{/if}
	{@render children?.()}
{/snippet}

{#if href}
	<!-- eslint-disable svelte/no-navigation-without-resolve -- callers pass resolved paths -->
	<a
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		href={disabled ? undefined : href}
		aria-disabled={disabled || undefined}
		role={disabled ? 'link' : undefined}
		tabindex={disabled ? -1 : undefined}
		{...rest}
	>
		{@render body()}
	</a>
	<!-- eslint-enable svelte/no-navigation-without-resolve -->
{:else}
	<button
		bind:this={ref}
		data-slot="button"
		class={cn(buttonVariants({ variant, size }), className)}
		{type}
		disabled={disabled || pending}
		aria-busy={pending || undefined}
		{...rest}
	>
		{@render body()}
	</button>
{/if}
