import { fileURLToPath } from 'node:url';
import adapter from '@sveltejs/adapter-static';
import tailwindcss from '@tailwindcss/vite';
import { sveltekit } from '@sveltejs/kit/vite';
import { playwright } from '@vitest/browser-playwright';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				// Runes for this repo's files; dependencies keep their own mode.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			// The gallery builds to static pages; the package itself is built by svelte-package.
			adapter: adapter({ fallback: '404.html' })
		})
	],
	resolve: {
		// Gallery examples import the package by its published name, so they read as an app's.
		alias: { '@cerulean-works/ui': fileURLToPath(new URL('./src/lib/index.ts', import.meta.url)) }
	},
	test: {
		expect: { requireAssertions: true },
		projects: [
			{
				extends: './vite.config.ts',
				test: {
					name: 'client',
					browser: {
						enabled: true,
						provider: playwright(),
						instances: [{ browser: 'chromium', headless: true }]
					},
					include: ['src/**/*.svelte.{test,spec}.{js,ts}']
				},
				// Bundled up front: found mid-run, Vite reloads the page and fails the file it was in.
				optimizeDeps: {
					include: [
						'bits-ui',
						'clsx',
						'esm-env',
						'svelte-sonner',
						'tailwind-merge',
						'tailwind-variants',
						'vitest-browser-svelte',
						'webgl-plot'
					]
				}
			},
			{
				extends: './vite.config.ts',
				test: {
					name: 'server',
					environment: 'node',
					include: ['src/**/*.{test,spec}.{js,ts}', 'tools/**/*.spec.ts'],
					exclude: ['src/**/*.svelte.{test,spec}.{js,ts}']
				}
			}
		]
	}
});
