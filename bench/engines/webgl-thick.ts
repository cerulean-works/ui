import { WebglPlot } from 'webgl-plot';
import { COLORS, type Engine } from './types.js';

const rgba = (hex: string): [number, number, number, number] => [
	parseInt(hex.slice(1, 3), 16) / 255,
	parseInt(hex.slice(3, 5), 16) / 255,
	parseInt(hex.slice(5, 7), 16) / 255,
	1
];

/**
 * webgl-plot's thick-line plotter: each line a strip of triangles `lineWidth` CSS pixels wide,
 * its points in a GPU texture and its joins (miters, bevels at sharp turns) worked out on the
 * CPU once at upload. Pan and zoom change a uniform, as with the thin plotter.
 */
export const engine: Engine = {
	mount(el, data, lineWidth) {
		const canvas = document.createElement('canvas');
		canvas.style.cssText = 'display:block;width:100%;height:100%';
		el.append(canvas);
		const plot = new WebglPlot(canvas, { antialias: true, backgroundColor: [1, 1, 1, 1] });
		const lines = plot.newThickLinePlotter(data.ys.length);
		const x0 = data.x[0];
		const span = data.x[data.x.length - 1] - x0;
		const sy = 2 / (data.yMax - data.yMin);
		lines.initLines(
			data.ys.map((y, s) => {
				const points = new Float32Array(y.length * 2);
				for (let i = 0; i < y.length; i++) {
					points[2 * i] = data.x[i] - x0;
					points[2 * i + 1] = y[i];
				}
				return {
					points,
					// In device pixels.
					thickness: lineWidth * (window.devicePixelRatio || 1),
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
