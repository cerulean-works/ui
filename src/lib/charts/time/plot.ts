import { WebGLHelpers, WebglLinePlot } from 'webgl-plot';
import type { Rgba } from './colors.js';
import type { Strip } from './lines.js';

/** What one frame shows: the x and y ranges in view, in the units of the strips' points. */
export interface Frame {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
	/** Device-pixel offsets to draw the lines at, for their width (see `penOffsets`). */
	pen: readonly [number, number][];
}

/**
 * The lines of a TimeChart on a WebGL canvas, drawn by webgl-plot's thin-line plotter: points
 * go to the GPU once, and a frame is a transform and a draw call per strip and pen offset.
 * The canvas is transparent; the chart's grid shows through it.
 */
export class LinePlot {
	readonly #gl: WebGL2RenderingContext;
	readonly #lines: WebglLinePlot;
	#strips: Strip[] = [];

	constructor(canvas: HTMLCanvasElement) {
		this.#gl = WebGLHelpers.createWebGL2Context(canvas, { antialias: true, transparent: true });
		// The thin-line plotter's cap only trims what `initLines` takes; gaps need as many strips
		// as they make.
		this.#lines = new WebglLinePlot(this.#gl, Infinity);
	}

	/** Puts `strips` on the GPU in their series' `colors`, replacing what was there. */
	setStrips(strips: Strip[], colors: readonly Rgba[]) {
		this.#strips = strips;
		this.#lines.initLines(strips.map((s) => ({ points: s.points, color: colors[s.series] })));
	}

	/** Recolours the strips on the GPU, as when the theme changes. */
	setColors(colors: readonly Rgba[]) {
		this.#strips.forEach((s, i) => this.#lines.updateLineColor(i, colors[s.series]));
	}

	/** Draws only the strips `shown` keeps, as the copy for the view and the pieces in it. */
	show(shown: (strip: Strip) => boolean) {
		this.#strips.forEach((s, i) => this.#lines.setLineEnabled(i, shown(s)));
	}

	/** Sizes the drawing buffer, in device pixels. */
	resize(width: number, height: number) {
		const canvas = this.#gl.canvas;
		if (canvas.width === width && canvas.height === height) return;
		canvas.width = width;
		canvas.height = height;
		this.#gl.viewport(0, 0, width, height);
	}

	draw(frame: Frame) {
		const gl = this.#gl;
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		this.#strips.forEach((s, i) => this.#lines.updateLineTransform(i, ...lineTransform(s, frame)));
		for (const [dx, dy] of frame.pen) {
			const offset: [number, number] = [
				(2 * dx) / gl.drawingBufferWidth,
				(2 * dy) / gl.drawingBufferHeight
			];
			this.#lines.setGlobalTransform([1, 1], offset);
			this.#lines.draw();
		}
	}

	/** Frees the GPU's buffers and the context, which browsers allow only a few of at once. */
	destroy() {
		if (this.#gl.isContextLost()) return;
		this.#lines.cleanup();
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}

/** How near the viewport a chart keeps its context, so it has lines as it scrolls in. */
const NEAR = 200;

/**
 * Keeps a LinePlot on `canvas` while `root` is on screen or within `NEAR` pixels of it, and
 * hands each new one to `onplot`: null when it goes, `'unavailable'` when the browser has no
 * WebGL 2. Browsers keep only so many contexts a page (Chrome 16) and drop the oldest past
 * that, so a chart scrolled away gives its context back and takes it again on the way back,
 * and a page of many charts never loses the ones in view. A context the browser drops itself
 * (a GPU reset, sleep) comes back the same way. Returns the function that stops it and frees
 * the context.
 */
export function keepPlot(
	canvas: HTMLCanvasElement,
	root: Element,
	onplot: (plot: LinePlot | null | 'unavailable') => void
): () => void {
	let plot: LinePlot | null = null;
	let lose: WEBGL_lose_context | null = null;
	/** The context is lost, and whether this chart gave it back (off screen) or the browser took it. */
	let lost = false;
	let released = false;
	const box = root.getBoundingClientRect();
	// Read now, not on the observer's first callback, so a chart in view has lines in its
	// first frame.
	let near = box.bottom >= -NEAR && box.top <= innerHeight + NEAR;

	const start = () => {
		try {
			plot = new LinePlot(canvas);
		} catch {
			onplot('unavailable');
			return;
		}
		lose ??= canvas.getContext('webgl2')?.getExtension('WEBGL_lose_context') ?? null;
		onplot(plot);
	};
	const release = () => {
		released = true;
		lose?.loseContext();
	};
	const reclaim = () => {
		released = false;
		lose?.restoreContext();
	};
	const onlost = (e: Event) => {
		// Without this the browser never gives the context back.
		e.preventDefault();
		lost = true;
		plot = null;
		onplot(null);
		// Back in view before the loss arrived. Asked after this event, as the browser allows a
		// restore only once its handlers have returned.
		if (released && near) setTimeout(reclaim);
	};
	const onrestored = () => {
		lost = false;
		if (near) start();
		else release();
	};
	canvas.addEventListener('webglcontextlost', onlost);
	canvas.addEventListener('webglcontextrestored', onrestored);
	if (near) start();

	const seen = new IntersectionObserver(
		([entry]) => {
			near = entry.isIntersecting;
			if (near && !plot && !lost) start();
			else if (near && lost && released) reclaim();
			else if (!near && plot) release();
		},
		{ rootMargin: `${NEAR}px` }
	);
	seen.observe(root);
	return () => {
		seen.disconnect();
		canvas.removeEventListener('webglcontextlost', onlost);
		canvas.removeEventListener('webglcontextrestored', onrestored);
		plot?.destroy();
		plot = null;
	};
}

/**
 * The scale and offset that take a strip's points to clip space (-1 to 1) for `frame`. The
 * offset, the strip's place in the view, is worked out here in 64-bit floats; the GPU only
 * scales the points' small offsets from the strip's first x and adds it, so a line is where
 * the axis says to well under a pixel even at the deepest zoom.
 */
export function lineTransform(
	strip: { x0: number },
	{ x0, x1, y0, y1 }: Frame
): [scale: [number, number], offset: [number, number]] {
	const sx = 2 / (x1 - x0);
	const sy = 2 / (y1 - y0);
	return [
		[sx, sy],
		[-1 + (strip.x0 - x0) * sx, -1 - y0 * sy]
	];
}
