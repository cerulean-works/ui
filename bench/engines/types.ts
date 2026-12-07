import type { Dataset } from '../data.js';

/** A mounted chart: the benchmark only ever moves its visible x range. */
export interface Chart {
	setRange(min: number, max: number): void;
	/**
	 * Resolves once every copy of the data is on the GPU, for an engine that uploads part of it
	 * after the first draw (TimeChart); without it, the first draw put everything up.
	 */
	uploaded?(): Promise<void>;
}

/** One time-series engine behind the same two calls. */
export interface Engine {
	/** Loading the engine itself (the Go runtime and its .wasm); timed apart from the draw. */
	prepare?(): Promise<void>;
	/**
	 * Draws `data` over its whole x range into `el`, which has its final size, with lines
	 * `lineWidth` CSS pixels wide (engines that cannot widen their lines say so).
	 */
	mount(el: HTMLElement, data: Dataset, lineWidth: number): Chart;
}

/** The light-mode series tokens, as hex for engines that cannot read CSS variables. */
export const COLORS = [
	'#2a78d6',
	'#eb6834',
	'#1baf7a',
	'#eda100',
	'#e87ba4',
	'#008300',
	'#4a3aa7',
	'#e34948'
];
