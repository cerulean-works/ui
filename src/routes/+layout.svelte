<script lang="ts">
	import './layout.css';
	import { HintLayer } from '@cerulean-works/ui';
	import { Toaster } from '@cerulean-works/ui';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { galleryPages } from '../gallery/pages.ts';

	let { children } = $props();

	const groups = galleryPages(Object.keys(import.meta.glob('./*/*/+page.svelte')));

	/** The app accents the gallery can preview: each app sets only this. */
	const ACCENTS = [
		['Flock', '#145a9a'],
		['Nest', '#8db8e4'],
		['Breadcrumbs', '#b4532a'],
		['Canopy', '#2f7d5b']
	] as const;

	let dark = $state(
		typeof document !== 'undefined' && document.documentElement.classList.contains('dark')
	);
	let accent = $state<string>(ACCENTS[0][1]);
	let contrast = $state(0.5);

	function setMode(next: boolean) {
		dark = next;
		document.documentElement.classList.toggle('dark', next);
		try {
			localStorage.setItem('cui-mode', next ? 'dark' : 'light');
		} catch {
			/* private mode: the choice lasts for the page */
		}
	}

	$effect(() => {
		document.documentElement.style.setProperty('--theme-accent', accent);
		document.documentElement.style.setProperty('--theme-contrast', String(contrast));
	});
</script>

<svelte:head><title>Cerulean UI</title></svelte:head>

<div class="grid h-dvh grid-cols-[13rem_1fr] bg-sidebar">
	<nav class="flex flex-col gap-4 overflow-y-auto px-3 py-4">
		<a href={resolve('/')} class="px-2 text-body font-semibold">Cerulean UI</a>
		{#each groups as [group, pages] (group)}
			<div class="grid gap-px">
				<h2 class="px-2 pb-1 text-small text-faint">{group}</h2>
				{#each pages as p (p.href)}
					<!-- eslint-disable svelte/no-navigation-without-resolve -- found from the route files -->
					<a
						href={p.href}
						class={[
							'flex h-7 items-center rounded-md px-2 text-body',
							page.url.pathname === p.href
								? 'bg-sidebar-accent text-foreground'
								: 'text-subtle hover:bg-sidebar-accent'
						]}
						aria-current={page.url.pathname === p.href ? 'page' : undefined}
					>
						{p.title}
					</a>
				{/each}
			</div>
		{/each}
	</nav>
	<div class="m-1.5 ml-0 flex min-w-0 flex-col overflow-hidden rounded-lg border bg-background">
		<header class="flex h-11 flex-none items-center gap-4 border-b border-divider px-5">
			<span class="text-body font-medium">{page.url.pathname === '/' ? 'Tokens' : ''}</span>
			<div class="ml-auto flex items-center gap-1" role="radiogroup" aria-label="Accent">
				{#each ACCENTS as [name, value] (name)}
					<button
						type="button"
						role="radio"
						aria-checked={accent === value}
						aria-label={name}
						title={name}
						class={[
							'size-5 rounded-full border-2',
							accent === value ? 'border-foreground' : 'border-transparent'
						]}
						style:background={value}
						onclick={() => (accent = value)}
					></button>
				{/each}
			</div>
			<label class="flex items-center gap-2 text-small text-muted-foreground">
				Contrast
				<input type="range" min="0" max="1" step="0.05" bind:value={contrast} class="w-20" />
			</label>
			<button
				type="button"
				class="h-7 rounded-md border px-2 text-small"
				onclick={() => setMode(!dark)}
			>
				{dark ? 'Light' : 'Dark'}
			</button>
		</header>
		<main class="min-h-0 flex-1 overflow-y-auto px-8 py-6">
			{@render children()}
		</main>
	</div>
</div>

<HintLayer />
<Toaster />
