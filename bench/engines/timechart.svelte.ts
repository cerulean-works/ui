import { flushSync, mount } from 'svelte';
import TimeChart from '../../src/lib/charts/time/TimeChart.svelte';
import type { Engine } from './types.js';
import './timechart.css';

/**
 * The library's own TimeChart, mounted as an app mounts it, axes, grid and readout included,
 * with the y range fixed as for every engine. Its lines are webgl-plot's thin lines drawn once
 * per pen offset (five times at DPR 2) for a 1.5 CSS px width, and a large first view goes up
 * thinned to four points a pixel column (M4) until the browser is idle. The fence reads its
 * canvas, which is the plot inside the axes, smaller than the 1200 x 400 box: the axes, grid
 * and readout are SVG and DOM, which no fence waits for.
 */
export const engine: Engine = {
	mount(el, data) {
		// Slurm's x is in epoch seconds; TimeChart's time axis is in milliseconds.
		const time = data.name === 'slurm-utilization';
		const k = time ? 1000 : 1;
		const x = time ? data.x.map((t) => t * k) : data.x;
		const props = $state({
			label: data.name,
			x: (time ? 'time' : 'step') as 'time' | 'step',
			series: data.ys.map((y, i) => ({ key: `s${i}`, x, y })),
			y: { min: data.yMin, max: data.yMax },
			range: null as { x0: number; x1: number } | null,
			class: 'h-full w-full'
		});
		// TimeChart puts its full copies up in an idle callback that its first draw asks for;
		// this one is watched so the harness knows when the upload is done.
		let uploaded = Promise.resolve();
		const idle = window.requestIdleCallback;
		window.requestIdleCallback = (callback, options) => {
			let done = () => {};
			uploaded = new Promise((resolve) => (done = resolve));
			return idle((deadline) => {
				callback(deadline);
				done();
			}, options);
		};
		mount(TimeChart, { target: el, props });
		flushSync();
		window.requestIdleCallback = idle;
		return {
			uploaded: () => uploaded,
			setRange(min, max) {
				props.range = { x0: min * k, x1: max * k };
				flushSync();
			}
		};
	}
};
