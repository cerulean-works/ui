import { WebglPlot } from 'webgl-plot';
import { COLORS, type Engine } from './types.js';

const rgba = (hex: string): [number, number, number, number] => [
	parseInt(hex.slice(1, 3), 16) / 255,
	parseInt(hex.slice(3, 5), 16) / 255,
	parseInt(hex.slice(5, 7), 16) / 255,
	1
];

/**
 * webgl-plot's thin-line plotter: every point is uploaded once to a GPU buffer, and pan and zoom
 * only change two uniforms, so a frame costs no CPU work per point. It draws every vertex every
 * frame (no decimation) as 1-device-pixel GL lines: ANGLE caps `lineWidth` at 1, so it cannot
 * draw `lineWidth`, and at DPR 2 its lines are half a CSS pixel. Kept as the hairline reference;
 * `webgl-thick` is webgl-plot at the asked width.
 */
export const engine: Engine = {
	mount(el, data) {
		const canvas = document.createElement('canvas');
		canvas.style.cssText = 'display:block;width:100%;height:100%';
		el.append(canvas);
		const plot = new WebglPlot(canvas, { antialias: true, backgroundColor: [1, 1, 1, 1] });
		const lines = plot.newThinLinePlotter(data.ys.length);

		const x0 = data.x[0];
		const span = data.x[data.x.length - 1] - x0;
		const sy = 2 / (data.yMax - data.yMin);
		lines.initLines(
			data.ys.map((y, s) => {
				// Float32 holds x as an offset from the first step, exact to 16M.
				const points = new Float32Array(y.length * 2);
				for (let i = 0; i < y.length; i++) {
					points[2 * i] = data.x[i] - x0;
					points[2 * i + 1] = y[i];
				}
				return {
					points,
					color: rgba(COLORS[s % COLORS.length]),
					scale: [2 / span, sy] as [number, number],
					offset: [-1, -1 - data.yMin * sy] as [number, number]
				};
			})
		);
		plot.clear();
		lines.draw();

		return {
			setRange(min, max) {
				const scale = span / (max - min);
				const left = -1 + (2 * (min - x0)) / span;
				lines.setGlobalTransform([scale, 1], [-1 - left * scale, 0]);
				plot.clear();
				lines.draw();
			}
		};
	}
};
