import { WebGLHelpers, WebglLinePlot } from 'webgl-plot';
import type { Rgba } from './colors.js';
import type { Strip } from './lines.js';

/** What one frame shows: the x and y ranges in view, in the units of the strips' points. */
export interface Frame {
	x0: number;
	x1: number;
	y0: number;
	y1: number;
	/** The x the strips' points are offsets from. */
	origin: number;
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

	draw({ x0, x1, y0, y1, origin, pen }: Frame) {
		const gl = this.#gl;
		gl.clearColor(0, 0, 0, 0);
		gl.clear(gl.COLOR_BUFFER_BIT);
		const sx = 2 / (x1 - x0);
		const sy = 2 / (y1 - y0);
		const ox = -1 - (x0 - origin) * sx;
		const oy = -1 - y0 * sy;
		for (const [dx, dy] of pen) {
			const offset: [number, number] = [
				ox + (2 * dx) / gl.drawingBufferWidth,
				oy + (2 * dy) / gl.drawingBufferHeight
			];
			this.#lines.setGlobalTransform([sx, sy], offset);
			this.#lines.draw();
		}
	}

	/** Frees the GPU's buffers and the context, which browsers allow only a few of at once. */
	destroy() {
		this.#lines.cleanup();
		this.#gl.getExtension('WEBGL_lose_context')?.loseContext();
	}
}
