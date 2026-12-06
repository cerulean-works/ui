import '../go/wasm_exec.js';
import wasm from '../go/main.wasm?url';
import type { Engine } from './types.js';

interface GoChart {
	load(
		canvas: HTMLCanvasElement,
		x: Uint8Array,
		ys: Uint8Array,
		series: number,
		yMin: number,
		yMax: number,
		thickness: number
	): void;
	draw(min: number, max: number): void;
}

declare global {
	// Set by wasm_exec.js and by the Go program.
	var Go: new () => { importObject: WebAssembly.Imports; run(i: WebAssembly.Instance): void };
	var goChart: GoChart;
}

const bytes = (a: Float64Array | Float32Array) =>
	new Uint8Array(a.buffer, a.byteOffset, a.byteLength);

/**
 * A minimal renderer in Go (`bench/go/main.go`), compiled to WebAssembly: it keeps the data in
 * Go memory, decimates to min/max per pixel column, rasterises into an RGBA buffer and puts it
 * on a 2D canvas with one `putImageData` per frame. Lines are not antialiased.
 */
export const engine: Engine = {
	async prepare() {
		const go = new Go();
		const { instance } = await WebAssembly.instantiateStreaming(fetch(wasm), go.importObject);
		go.run(instance);
	},
	mount(el, data) {
		const canvas = document.createElement('canvas');
		canvas.style.cssText = 'display:block;width:100%;height:100%';
		el.append(canvas);
		const dpr = window.devicePixelRatio || 1;
		canvas.width = Math.round(el.clientWidth * dpr);
		canvas.height = Math.round(el.clientHeight * dpr);

		const ys = new Float32Array(data.ys.length * data.x.length);
		data.ys.forEach((y, s) => ys.set(y, s * data.x.length));
		goChart.load(
			canvas,
			bytes(data.x),
			bytes(ys),
			data.ys.length,
			data.yMin,
			data.yMax,
			Math.round(dpr)
		);
		goChart.draw(data.x[0], data.x[data.x.length - 1]);
		return { setRange: (min, max) => goChart.draw(min, max) };
	}
};
