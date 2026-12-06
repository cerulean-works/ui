/**
 * The TimeChart engine benchmark: `node bench/run.ts [runs]` (default 5).
 *
 * Builds the Go renderer and the harness, measures each engine's shipped bytes, then loads the
 * harness in a headed, GPU-backed Chrome once per engine, dataset and run, and writes
 * `bench/results/<date>.json` (every number) and `<date>.md` (medians across runs).
 */
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { cpus, platform, release } from 'node:os';
import { extname, join } from 'node:path';
import { brotliCompressSync, constants, gzipSync } from 'node:zlib';
import { chromium } from 'playwright';
import type { BenchResult } from './main.js';

const ROOT = new URL('.', import.meta.url).pathname;
// Builds go outside the repo's checked tree (see vite.config.ts).
const OUT = join(ROOT, '../node_modules/.bench');
const DIST = join(OUT, 'dist');
const RUNS = Number(process.argv[2] ?? 5);
// A Retina display, as on the lab's Macs: twice the pixels each way of a DPR 1 screen.
const DPR = Number(process.env.BENCH_DPR ?? 2);
const ENGINES = ['uplot', 'webgl', 'go'];
const DATASETS = ['loss-8x250k', 'loss-8x10k', 'slurm-utilization'];
// Uncapped frames, so a frame's time is its cost and not the display's 60 or 120 Hz; and no
// throttling of a window that loses focus while the run goes on.
const CHROME_ARGS = [
	'--disable-frame-rate-limit',
	'--disable-gpu-vsync',
	'--disable-backgrounding-occluded-windows',
	'--disable-renderer-backgrounding',
	'--disable-background-timer-throttling'
];

execFileSync('sh', [join(ROOT, 'go/build.sh')], { stdio: 'inherit' });
const vite = (env: Record<string, string>) =>
	execFileSync('npx', ['vite', 'build', '--config', join(ROOT, 'vite.config.ts')], {
		stdio: 'inherit',
		env: { ...process.env, ...env }
	});
vite({});
for (const engine of ENGINES) vite({ BENCH_ENGINE: engine });

/**
 * What an app ships per engine: its module built alone (library, adapter, CSS, and for Go the
 * glue and the .wasm), minified by Vite, then gzip -9 and brotli 11 per file.
 */
function bundleSize(engine: string, only = /./) {
	const dir = join(OUT, 'size', engine, 'assets');
	const files = readdirSync(dir)
		.filter((f) => only.test(f))
		.sort();
	const bytes = files.map((f) => readFileSync(join(dir, f)));
	const sum = (f: (b: Buffer) => Uint8Array) => bytes.reduce((n, b) => n + f(b).length, 0);
	return {
		files,
		minified: sum((b) => b),
		gzip: sum((b) => gzipSync(b, { level: 9 })),
		brotli: sum((b) => brotliCompressSync(b, { params: { [constants.BROTLI_PARAM_QUALITY]: 11 } }))
	};
}

const TYPES: Record<string, string> = {
	'.html': 'text/html',
	'.js': 'text/javascript',
	'.css': 'text/css',
	'.wasm': 'application/wasm'
};
const server = createServer((req, res) => {
	const asked = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
	const path = join(DIST, asked.endsWith('/') ? `${asked}index.html` : asked);
	try {
		const body = readFileSync(path);
		const type = TYPES[extname(path)] ?? 'application/octet-stream';
		// Cross-origin isolated, so performance.now() ticks in microseconds, not 100 us steps.
		res
			.writeHead(200, {
				'content-type': type,
				'cross-origin-opener-policy': 'same-origin',
				'cross-origin-embedder-policy': 'require-corp'
			})
			.end(body);
	} catch {
		res.writeHead(404).end();
	}
});
await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
const base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/`;

mkdirSync(join(ROOT, 'results/raw'), { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: false, args: CHROME_ARGS });
type Run = BenchResult & { run: number; devicePixelRatio: number };
const runs: Run[] = [];
for (let run = 0; run < RUNS; run++) {
	for (const data of DATASETS) {
		for (const engine of ENGINES) {
			const page = await browser.newPage({
				viewport: { width: 1280, height: 720 },
				deviceScaleFactor: DPR
			});
			await page.goto(`${base}?engine=${engine}&data=${data}`);
			await page.waitForFunction(() => window.benchResult, null, { timeout: 180_000 });
			const result = await page.evaluate(() => window.benchResult!);
			if ('error' in result) throw new Error(`${engine} ${data}: ${result.error}`);
			const devicePixelRatio = await page.evaluate(() => window.devicePixelRatio);
			// What each engine drew after the pan and zoom (back at the whole range), to check by eye.
			if (run === 0)
				await page
					.locator('#chart')
					.screenshot({ path: join(ROOT, `results/raw/${engine}-${data}.png`) });
			runs.push({ run, devicePixelRatio, ...result });
			console.log(run, data, engine, result.firstDrawMs.toFixed(1), 'ms first draw');
			await page.close();
		}
	}
}
const chrome = browser.version();
await browser.close();
server.close();

const quantile = (xs: number[], q: number) => {
	const s = [...xs].sort((a, b) => a - b);
	const i = (s.length - 1) * q;
	return s[Math.floor(i)] + (s[Math.ceil(i)] - s[Math.floor(i)]) * (i - Math.floor(i));
};
const median = (xs: number[]) => quantile(xs, 0.5);

type Size = ReturnType<typeof bundleSize>;
const sizes: { uplot: Size; webgl: Size; go: Size & { wasm: Size } } = {
	uplot: bundleSize('uplot'),
	webgl: bundleSize('webgl'),
	go: { ...bundleSize('go'), wasm: bundleSize('go', /\.wasm$/) }
};
const summary = DATASETS.flatMap((data) =>
	ENGINES.map((engine) => {
		const these = runs.filter((r) => r.engine === engine && r.data === data);
		const per = (f: (r: Run) => number) => median(these.map(f));
		return {
			engine,
			data,
			points: these[0].points,
			prepareMs: per((r) => r.prepareMs),
			firstDrawMs: per((r) => r.firstDrawMs),
			frameP50: per((r) => quantile(r.frameMs, 0.5)),
			frameP95: per((r) => quantile(r.frameMs, 0.95)),
			workP50: per((r) => quantile(r.workMs, 0.5)),
			workP95: per((r) => quantile(r.workMs, 0.95)),
			fencedP50: per((r) => quantile(r.fencedMs, 0.5)),
			fencedP95: per((r) => quantile(r.fencedMs, 0.95)),
			fenceMs: per((r) => r.fenceMs),
			gzip: sizes[engine as keyof typeof sizes].gzip
		};
	})
);

const date = new Date().toLocaleDateString('sv'); // local YYYY-MM-DD
const env = {
	date,
	chrome,
	chromeArgs: CHROME_ARGS,
	renderer: runs[0].renderer,
	devicePixelRatio: runs[0].devicePixelRatio,
	cpu: cpus()[0].model,
	os: `${platform()} ${release()}`,
	runs: RUNS,
	chart: '1200 x 400 CSS px'
};
writeFileSync(
	join(ROOT, `results/${date}.json`),
	JSON.stringify({ env, sizes, summary, runs }, null, '\t') + '\n'
);

const ms = (n: number) => (n < 10 ? n.toFixed(2) : n.toFixed(1));
const kb = (n: number) => `${(n / 1024).toFixed(1)} KB`;
const table = [
	'| Engine | Dataset | Points | First draw | Frame p50 | Frame p95 | Work p50 | Work p95 | GPU-fenced p50 | GPU-fenced p95 | Fence alone | Bundle (gzip) |',
	'| --- | --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |',
	...summary.map(
		(s) =>
			`| ${s.engine} | ${s.data} | ${s.points.toLocaleString('en')} | ${ms(s.firstDrawMs)} | ` +
			`${ms(s.frameP50)} | ${ms(s.frameP95)} | ${ms(s.workP50)} | ${ms(s.workP95)} | ` +
			`${ms(s.fencedP50)} | ${ms(s.fencedP95)} | ${ms(s.fenceMs)} | ${kb(s.gzip)} |`
	)
];
const sizeRows = Object.entries(sizes).map(
	([engine, s]) =>
		`| ${engine} | ${s.files.join(', ')} | ${kb(s.minified)} | ${kb(s.gzip)} | ${kb(s.brotli)} |`
);
writeFileSync(
	join(ROOT, `results/${date}.md`),
	[
		`# TimeChart engine benchmark, ${date}`,
		'',
		`Chrome ${chrome}, headed, on ${env.cpu} (${env.os}), device pixel ratio ` +
			`${env.devicePixelRatio}. WebGL renderer: \`${env.renderer}\`. Chart ${env.chart}. ` +
			`Medians of ${RUNS} runs; times in ms.`,
		'',
		...table,
		'',
		'| Engine | Files | Minified | gzip | brotli |',
		'| --- | --- | ---: | ---: | ---: |',
		...sizeRows,
		'',
		`Go's .wasm alone: ${kb(sizes.go.wasm.gzip)} gzip. Go's load (fetch and instantiate the ` +
			`.wasm, not in first draw): ` +
			summary
				.filter((s) => s.engine === 'go')
				.map((s) => `${ms(s.prepareMs)} ms (${s.data})`)
				.join(', ') +
			'.',
		''
	].join('\n')
);
console.log(table.join('\n'));
