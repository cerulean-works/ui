import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';

const engine = process.env.BENCH_ENGINE;

/**
 * The harness alone, built into `node_modules/.bench` (out of the checked and linted tree), without the gallery's SvelteKit and Tailwind plugins. With BENCH_ENGINE set
 * it builds just that engine's module (library, adapter, CSS, .wasm and glue) into
 * `node_modules/.bench/size/<engine>`, which is what an app would ship for it.
 */
export default defineConfig({
	root: fileURLToPath(new URL('.', import.meta.url)),
	base: './',
	logLevel: 'warn',
	plugins: [
		{
			// The repo's package.json marks only CSS as having side effects; Go's glue is a script
			// that only sets `globalThis.Go`, so it must be kept.
			name: 'keep-wasm-exec',
			transform: (code, id) =>
				id.endsWith('wasm_exec.js') ? { code, moduleSideEffects: true } : undefined
		}
	],
	build: engine
		? {
				outDir: `../node_modules/.bench/size/${engine}`,
				emptyOutDir: true,
				assetsInlineLimit: 0,
				target: 'es2022',
				rollupOptions: {
					input: fileURLToPath(new URL(`./engines/${engine}.ts`, import.meta.url)),
					preserveEntrySignatures: 'exports-only'
				}
			}
		: {
				outDir: '../node_modules/.bench/dist',
				emptyOutDir: true,
				assetsInlineLimit: 0,
				target: 'es2022'
			}
});
