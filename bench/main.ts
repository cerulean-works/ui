/**
 * One measurement per page load: `?engine=<engine>&data=<dataset>&width=<CSS px>`. The result lands on
 * `window.benchResult` for `run.mjs` to collect.
 */
import { dataset, panZoomSteps, type DatasetName } from './data.js';
import type { Engine } from './engines/types.js';

export interface BenchResult {
	engine: string;
	data: string;
	points: number;
	/** ms to load the engine itself (Go: instantiate the .wasm); not part of the first draw. */
	prepareMs: number;
	/**
	 * ms from handing the data over to a painted frame: mount, the next rAF, then the GPU fence
	 * on the chart's canvas, so the GPU's upload and first draw count too.
	 */
	firstDrawMs: number;
	/**
	 * ms from handing the data over until every copy of it is on the GPU (fenced): the first
	 * draw for most engines; later for one that uploads the rest when the browser is idle.
	 */
	fullUploadMs: number;
	/**
	 * Per pan/zoom step: ms between this step's frame and the next (rAF timestamps), the step
	 * fenced so its GPU work is in it.
	 */
	frameMs: number[];
	/** Per pan/zoom step: ms of script for the step, microtasks included; GPU work is not. */
	workMs: number[];
	/**
	 * Per pan/zoom step, in a second pass: ms for the step plus a GPU fence (`gpuFence`), so work
	 * the GPU does after the script returns is counted too.
	 */
	fencedMs: number[];
	/**
	 * The fence alone on the same canvas with nothing new drawn. Kept for reference only: it is
	 * not the fence's cost inside a step, so it is not subtracted from `fencedMs`.
	 */
	fenceMs: number;
	renderer: string;
}

declare global {
	interface Window {
		benchResult?: BenchResult | { error: string };
	}
}

const engines: Record<string, () => Promise<{ engine: Engine }>> = {
	uplot: () => import('./engines/uplot.js'),
	webgl: () => import('./engines/webgl.js'),
	go: () => import('./engines/go.js'),
	'webgl-thick': () => import('./engines/webgl-thick.js'),
	timechart: () => import('./engines/timechart.svelte.js')
};

const frame = () => new Promise<number>((resolve) => requestAnimationFrame(resolve));

/**
 * Waits until the GPU has finished drawing `canvas`: copies it into a texture of another WebGL
 * context and reads one pixel back, which cannot return before the copy, nor the copy before
 * the canvas's own pending GPU work. The same for every engine, 2D canvas or WebGL.
 */
function fence(): (canvas: HTMLCanvasElement) => void {
	const gl = document.createElement('canvas').getContext('webgl2')!;
	const texture = gl.createTexture();
	gl.bindTexture(gl.TEXTURE_2D, texture);
	gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
	const target = gl.createFramebuffer();
	const pixel = new Uint8Array(4);
	return (canvas) => {
		gl.bindTexture(gl.TEXTURE_2D, texture);
		gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
		gl.bindFramebuffer(gl.FRAMEBUFFER, target);
		gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, texture, 0);
		gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
	};
}

const median = (xs: number[]) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

function webglRenderer(): string {
	const gl = document.createElement('canvas').getContext('webgl2');
	const info = gl?.getExtension('WEBGL_debug_renderer_info');
	return gl && info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : 'unavailable';
}

async function run(): Promise<BenchResult> {
	const params = new URLSearchParams(location.search);
	const name = params.get('engine') ?? 'uplot';
	const which = (params.get('data') ?? 'loss-8x10k') as DatasetName;
	const lineWidth = Number(params.get('width') ?? 1.5);
	const data = dataset(which);
	const el = document.getElementById('chart')!;

	const { engine } = await engines[name]();
	let t = performance.now();
	await engine.prepare?.();
	const prepareMs = performance.now() - t;
	const gpuFence = fence();
	await frame();
	await frame();

	t = performance.now();
	const chart = engine.mount(el, data, lineWidth);
	await frame();
	const canvas = el.querySelector('canvas')!;
	gpuFence(canvas);
	const firstDrawMs = performance.now() - t;
	await chart.uploaded?.();
	gpuFence(canvas);
	const fullUploadMs = chart.uploaded ? performance.now() - t : firstDrawMs;

	// Each step fenced, so a WebGL engine cannot queue GPU work ahead of the frames and look
	// cheaper than it is; work is the script alone.
	const frameMs: number[] = [];
	const workMs: number[] = [];
	let last = await frame();
	for (const [min, max] of panZoomSteps(data.x)) {
		const start = performance.now();
		chart.setRange(min, max);
		await null; // engines that batch into a microtask (uPlot) draw before this resumes
		workMs.push(performance.now() - start);
		gpuFence(canvas);
		const now = await frame();
		frameMs.push(now - last);
		last = now;
	}

	// A warm-up fence, so the first fenced step does not carry anything left over.
	await frame();
	gpuFence(canvas);
	const fencedMs: number[] = [];
	for (const [min, max] of panZoomSteps(data.x)) {
		await frame();
		const start = performance.now();
		chart.setRange(min, max);
		await null;
		gpuFence(canvas);
		fencedMs.push(performance.now() - start);
	}
	const fenceOnly: number[] = [];
	for (let i = 0; i < 30; i++) {
		await frame();
		const start = performance.now();
		gpuFence(canvas);
		fenceOnly.push(performance.now() - start);
	}

	return {
		engine: name,
		data: which,
		points: data.x.length * data.ys.length,
		prepareMs,
		firstDrawMs,
		fullUploadMs,
		frameMs,
		workMs,
		fencedMs,
		fenceMs: median(fenceOnly),
		renderer: webglRenderer()
	};
}

run().then(
	(result) => (window.benchResult = result),
	(error: unknown) => (window.benchResult = { error: String(error) })
);
