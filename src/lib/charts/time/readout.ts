/**
 * What the cursor reads: each series' point nearest it. Ported from flock's chart readout,
 * which reads a hundred runs every frame the cursor moves, so it is a binary search per series
 * and nothing more.
 */
import { lowerBound } from './lines.js';

/** A series as the readout sees it: x ascending, y with NaN for gaps. */
export interface ReadSeries {
	x: ArrayLike<number>;
	y: ArrayLike<number>;
}

/** One series' point at the cursor. */
export interface Reading {
	/** Index of the series in the chart's list. */
	series: number;
	/** Index of the point in the series. */
	index: number;
	x: number;
	y: number;
}

/** Index of the point of ascending `xs` nearest `x`, the earlier one on a tie; -1 when empty. */
export function nearestIndex(xs: ArrayLike<number>, x: number): number {
	const n = xs.length;
	if (!n) return -1;
	let lo = 0;
	let hi = n - 1;
	while (lo < hi) {
		const mid = (lo + hi) >> 1;
		if (xs[mid] < x) lo = mid + 1;
		else hi = mid;
	}
	return lo > 0 && x - xs[lo - 1] <= xs[lo] - x ? lo - 1 : lo;
}

/**
 * The point of `s` the cursor at `x` reads: the nearest one while `x` is inside the series'
 * span, and past its ends only within `tol`, so a run that stopped early reads nothing at the
 * chart's right edge. -1 for none.
 */
export function pointAt(s: ReadSeries, x: number, tol: number): number {
	const i = nearestIndex(s.x, x);
	if (i < 0) return -1;
	const inside = x >= s.x[0] && x <= s.x[s.x.length - 1];
	return inside || Math.abs(s.x[i] - x) <= tol ? i : -1;
}

/**
 * Where the cursor's rule goes for a pointer at `x`: on the nearest point any series has, so
 * every reading is of a point actually logged there. `x` itself when no series reads one.
 */
export function snapX(series: readonly ReadSeries[], x: number, tol: number): number {
	let best = x;
	let distance = Infinity;
	for (const s of series) {
		const i = pointAt(s, x, tol);
		if (i < 0) continue;
		const d = Math.abs(s.x[i] - x);
		if (d < distance) [best, distance] = [s.x[i], d];
	}
	return best;
}

/**
 * Where the keyboard cursor goes from `x`: to the first x any series logged at least `by` past
 * it, or before it for a negative `by`. A `by` of a hundredth of the view moves point by point
 * through sparse data and a hundredth at a time through dense data. Null when no series has a
 * point that far.
 */
export function stepX(series: readonly ReadSeries[], x: number, by: number): number | null {
	const to = x + by;
	let best: number | null = null;
	for (const s of series) {
		let i = lowerBound(s.x, to);
		if (by < 0 && (i === s.x.length || s.x[i] > to)) i--;
		if (i < 0 || i >= s.x.length) continue;
		const at = s.x[i];
		if (best === null || (by > 0 ? at < best : at > best)) best = at;
	}
	return best;
}

/**
 * Every series' point at `x`, highest value first so the rows stack as the lines do. A point
 * whose y is not finite is a gap and reads nothing.
 */
export function readAt(series: readonly ReadSeries[], x: number, tol: number): Reading[] {
	const readings: Reading[] = [];
	series.forEach((s, k) => {
		const i = pointAt(s, x, tol);
		if (i >= 0 && Number.isFinite(s.y[i]))
			readings.push({ series: k, index: i, x: s.x[i], y: s.y[i] });
	});
	return readings.sort((a, b) => b.y - a.y || a.series - b.series);
}

/**
 * Which readings a readout of `total` rows lists when only `fit` rows fit: the first ones, and
 * how many more there are under them.
 */
export function fitRows(total: number, fit: number): { rows: number; more: number } {
	if (total <= fit) return { rows: total, more: 0 };
	const rows = Math.max(1, fit - 1);
	return { rows, more: total - rows };
}

/**
 * Which side of the rule the readout sits: away from the pointer's half of the plot, where the
 * lines still to read are. `fx` is the rule's place across the plot, 0 to 1.
 */
export const readoutSide = (fx: number): 'left' | 'right' => (fx > 0.5 ? 'left' : 'right');
