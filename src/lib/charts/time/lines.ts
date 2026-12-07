/**
 * Series turned into what the GPU draws: unbroken strips of points, thinned for a first draw
 * of the whole range, and the y extremes of any index range for fitting y to the view.
 */

/** One unbroken run of a series' points, as webgl-plot takes it: x, y interleaved. */
export interface Strip {
	/** Index of the series in the chart's list, for its colour. */
	series: number;
	points: Float32Array;
}

/**
 * The strips of one series: its points split at every non-finite y (a gap), with x taken from
 * `origin` so 32-bit floats keep it exact (steps to 16 million, milliseconds to 4.6 hours past
 * the first point, and to the millisecond's fraction of a pixel beyond). A point alone between
 * gaps draws no line and is left out; the readout still reads it.
 */
export function stripsOf(
	x: ArrayLike<number>,
	y: ArrayLike<number>,
	series: number,
	origin: number
): Strip[] {
	const strips: Strip[] = [];
	const n = Math.min(x.length, y.length);
	let start = 0;
	for (let i = 0; i <= n; i++) {
		if (i < n && Number.isFinite(y[i])) continue;
		if (i - start > 1) {
			const points = new Float32Array((i - start) * 2);
			for (let j = start; j < i; j++) {
				points[(j - start) * 2] = x[j] - origin;
				points[(j - start) * 2 + 1] = y[j];
			}
			strips.push({ series, points });
		}
		start = i + 1;
	}
	return strips;
}

/** A thinned series: its kept points, NaN in `y` where a gap was. */
export interface Thinned {
	x: Float64Array;
	y: Float64Array;
}

/**
 * The points of `x`, `y` that a line `columns` pixels wide from `x0` to `x1` cannot do without
 * (M4): in each pixel column its first, lowest, highest and last point, in order. Drawn as a
 * line, they light the same pixels the whole series would, from at most four points a column.
 * Gaps are kept as one NaN each; points outside `x0` to `x1` are dropped.
 */
export function thin(
	x: ArrayLike<number>,
	y: ArrayLike<number>,
	x0: number,
	x1: number,
	columns: number
): Thinned {
	const n = Math.min(x.length, y.length);
	// Every point kept, gap marks included, is a different input point.
	const outX = new Float64Array(n);
	const outY = new Float64Array(n);
	let k = 0;
	const keep = (i: number) => {
		outX[k] = x[i];
		outY[k++] = y[i];
	};
	const scale = columns / (x1 - x0);
	let column = NaN;
	let first = -1;
	let low = -1;
	let high = -1;
	let last = -1;
	// The column's points, in index order and without repeats.
	const flush = () => {
		if (first < 0) return;
		const a = Math.min(low, high);
		const b = Math.max(low, high);
		keep(first);
		if (a !== first) keep(a);
		if (b !== a && b !== first) keep(b);
		if (last !== b && last !== first) keep(last);
		first = -1;
	};
	for (let i = 0; i < n; i++) {
		const xi = x[i];
		if (xi < x0 || xi > x1) continue;
		const v = y[i];
		if (!Number.isFinite(v)) {
			flush();
			if (k && !Number.isNaN(outY[k - 1])) {
				outX[k] = xi;
				outY[k++] = NaN;
			}
			continue;
		}
		const c = Math.min(columns - 1, Math.floor((xi - x0) * scale));
		if (c !== column || first < 0) {
			flush();
			column = c;
			first = low = high = i;
		}
		if (v < y[low]) low = i;
		if (v > y[high]) high = i;
		last = i;
	}
	flush();
	return { x: outX.slice(0, k), y: outY.slice(0, k) };
}

/** Index of the first of ascending `xs` at or after `x`; `xs.length` when none is. */
export function lowerBound(xs: ArrayLike<number>, x: number): number {
	let lo = 0;
	let hi = xs.length;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (xs[mid] < x) lo = mid + 1;
		else hi = mid;
	}
	return lo;
}

/** Points per block of `Extents`: a query reads at most two partial blocks and the rest whole. */
const BLOCK = 256;

/**
 * The least and greatest finite y over any index range of a series, from the extremes of
 * blocks of `BLOCK` points: fitting y to a view of a quarter million points reads about a
 * thousand numbers, so it can follow pan and zoom every frame.
 */
export class Extents {
	readonly #y: ArrayLike<number>;
	readonly #lo: Float64Array;
	readonly #hi: Float64Array;

	constructor(y: ArrayLike<number>) {
		this.#y = y;
		const blocks = Math.ceil(y.length / BLOCK);
		this.#lo = new Float64Array(blocks).fill(Infinity);
		this.#hi = new Float64Array(blocks).fill(-Infinity);
		for (let i = 0; i < y.length; i++) {
			const v = y[i];
			if (!Number.isFinite(v)) continue;
			const b = (i / BLOCK) | 0;
			if (v < this.#lo[b]) this.#lo[b] = v;
			if (v > this.#hi[b]) this.#hi[b] = v;
		}
	}

	/** [least, greatest] over indices `i0` to `i1`, both included; [Inf, -Inf] when none is finite. */
	of(i0: number, i1: number): [number, number] {
		let lo = Infinity;
		let hi = -Infinity;
		const y = this.#y;
		const from = Math.max(0, i0);
		const to = Math.min(y.length - 1, i1);
		let i = from;
		while (i <= to) {
			const b = (i / BLOCK) | 0;
			if (i % BLOCK === 0 && (b + 1) * BLOCK - 1 <= to) {
				if (this.#lo[b] < lo) lo = this.#lo[b];
				if (this.#hi[b] > hi) hi = this.#hi[b];
				i += BLOCK;
				continue;
			}
			const v = y[i++];
			if (!Number.isFinite(v)) continue;
			if (v < lo) lo = v;
			if (v > hi) hi = v;
		}
		return [lo, hi];
	}
}

/**
 * Where to draw a line again to widen it to `width` CSS pixels: offsets in device pixels along
 * x and y, one device pixel apart at most. GL lines are one device pixel wide whatever is asked
 * (`lineWidth` above 1 is not supported in Chrome or Safari), and webgl-plot's thick lines
 * cost 6x the first draw, so a wide line is the thin one drawn a few times: five at a device
 * pixel ratio of 2, one at 1, where a pixel is already wide enough.
 */
export function penOffsets(dpr: number, width = 1.5): [dx: number, dy: number][] {
	const reach = (width * dpr - 1) / 2;
	const offsets: [number, number][] = [[0, 0]];
	if (reach < 0.5) return offsets;
	const steps = Math.ceil(reach);
	for (let k = 1; k <= steps; k++) {
		const d = (k * reach) / steps;
		offsets.push([d, 0], [-d, 0], [0, d], [0, -d]);
	}
	return offsets;
}
