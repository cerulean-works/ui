<script lang="ts" module>
	import type { ToasterProps as SonnerProps } from 'svelte-sonner';

	/** One place for toasts in every app: apps pass no `position`. */
	export const TOAST_POSITION = 'bottom-right';

	export type ToasterProps = Omit<SonnerProps, 'theme' | 'position'> & {
		/** Forces a mode. By default it follows the `.dark` class on the root element. */
		theme?: 'light' | 'dark';
	};
</script>

<script lang="ts">
	import { Toaster as Sonner } from 'svelte-sonner';
	import Icon from '../icon/Icon.svelte';

	let { theme, toastOptions, offset, ...rest }: ToasterProps = $props();

	/** The root element's mode, kept in step with its class (not the OS's preference). */
	let rootMode = $state<'light' | 'dark'>('light');

	$effect(() => {
		const root = document.documentElement;
		const read = () => (rootMode = root.classList.contains('dark') ? 'dark' : 'light');
		read();
		const observer = new MutationObserver(read);
		observer.observe(root, { attributes: true, attributeFilter: ['class'] });
		return () => observer.disconnect();
	});
</script>

<!--
	@component
	Where toasts appear: mount it once, in the root layout, and call `toast` from anywhere.

	```svelte
	<Toaster />

	<script>
		import { toast } from '@cerulean-works/ui';
		toast.success('Run sweep-17 queued');
		toast.error('Could not reach the cluster', { description: 'nchc-login-2 timed out' });
	</script>
	```
-->
<!-- Above a BottomBar when one is mounted (it sets `--bottom-bar-clear`), so none sits on it. -->
<Sonner
	theme={theme ?? rootMode}
	position={TOAST_POSITION}
	offset={offset ?? { bottom: 'calc(24px + var(--bottom-bar-clear, 0px))' }}
	mobileOffset={{ bottom: 'calc(16px + var(--bottom-bar-clear, 0px))' }}
	style="--normal-bg: var(--popover); --normal-text: var(--popover-foreground); --normal-border: var(--border); --border-radius: var(--radius);"
	toastOptions={{
		...toastOptions,
		classes: {
			toast: 'font-sans! text-body! shadow-popover! py-3! px-3.5!',
			title: 'font-medium!',
			description: 'text-muted-foreground!',
			// The action reads as a quiet button beside the message, not sonner's inverted pill.
			actionButton:
				'h-7! rounded-md! border! border-border! bg-background! px-2! text-small! font-medium! text-foreground! hover:bg-muted!',
			...toastOptions?.classes
		}
	}}
	{...rest}
>
	{#snippet loadingIcon()}
		<Icon name="loader-circle" size="md" class="animate-spin text-muted-foreground" />
	{/snippet}
	{#snippet successIcon()}
		<Icon name="circle-check" size="md" class="text-state-finished" />
	{/snippet}
	{#snippet errorIcon()}
		<Icon name="octagon-x" size="md" class="text-destructive" />
	{/snippet}
	{#snippet infoIcon()}
		<Icon name="info" size="md" class="text-muted-foreground" />
	{/snippet}
	{#snippet warningIcon()}
		<Icon name="triangle-exclamation-point" size="md" class="text-state-preempting" />
	{/snippet}
</Sonner>
