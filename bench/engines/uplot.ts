import uPlot from 'uplot';
import 'uplot/dist/uPlot.min.css';
import { COLORS, type Engine } from './types.js';

/**
 * uPlot, bare: no axes, legend or cursor, so it draws only what the other engines draw (lines).
 * It decimates to min/max per pixel column itself and redraws on the CPU into a 2D canvas.
 */
export const engine: Engine = {
	mount(el, data, lineWidth) {
		const chart = new uPlot(
			{
				width: el.clientWidth,
				height: el.clientHeight,
				scales: { x: { time: false }, y: { auto: false, range: [data.yMin, data.yMax] } },
				axes: [{ show: false }, { show: false }],
				legend: { show: false },
				cursor: { show: false },
				series: [
					{},
					...data.ys.map((_, i) => ({
						stroke: COLORS[i % COLORS.length],
						width: lineWidth,
						points: { show: false }
					}))
				]
			},
			[data.x, ...data.ys] as unknown as uPlot.AlignedData,
			el
		);
		return { setRange: (min, max) => chart.setScale('x', { min, max }) };
	}
};
