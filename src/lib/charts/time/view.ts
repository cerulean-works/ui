/**
 * The window a TimeChart shows: the x range pan and zoom move, kept inside the data, and the
 * y domain fitted to what is in it.
 */
import { niceDomain } from './scale.js';

/** A visible x range, `x0` < `x1`, in the units of x. */
export interface XRange {
	x0: number;
	x1: number;
}

/**
 * How far in a chart zooms: to a ten-thousandth of its data's span, a few points of a run of
 * a quarter million steps. Deep enough to read single points; the lines stay where the axis
 * says at any zoom (see `lineTransform`).
 */
export const MAX_ZOOM = 1e4;

/** First to last x over every series, widened to a unit when there is one x; null without any. */
export function extentOf(series: readonly { x: ArrayLike<number> }[]): XRange | null {
	let x0 = Infinity;
	let x1 = -Infinity;
	for (const { x } of series) {
		if (!x.length) continue;
		x0 = Math.min(x0, x[0]);
		x1 = Math.max(x1, x[x.length - 1]);
	}
	if (!(x1 >= x0)) return null;
	return x1 > x0 ? { x0, x1 } : { x0: x0 - 0.5, x1: x1 + 0.5 };
}

/** `range` moved inside `bounds` and no wider than them; its span kept where it fits. */
export function clampRange(range: XRange, bounds: XRange): XRange {
	const span = Math.min(range.x1 - range.x0, bounds.x1 - bounds.x0);
	const x0 = Math.min(Math.max(range.x0, bounds.x0), bounds.x1 - span);
	return { x0, x1: x0 + span };
}

/**
 * `range` scaled by `factor` about `at` (a factor under 1 zooms in), so the x under the pointer
 * stays under it. Kept inside `bounds`, and no narrower than `MAX_ZOOM` allows.
 */
export function zoomAt(range: XRange, at: number, factor: number, bounds: XRange): XRange {
	const full = bounds.x1 - bounds.x0;
	const span = Math.min(full, Math.max(full / MAX_ZOOM, (range.x1 - range.x0) * factor));
	const share = (at - range.x0) / (range.x1 - range.x0);
	const x0 = at - share * span;
	return clampRange({ x0, x1: x0 + span }, bounds);
}

/** `range` moved by `dx` (in x units), stopping at the ends of `bounds`. */
export function panBy(range: XRange, dx: number, bounds: XRange): XRange {
	return clampRange({ x0: range.x0 + dx, x1: range.x1 + dx }, bounds);
}

/**
 * What a chart's `range` should hold for a view: null when it shows all of `bounds`, so "all"
 * stays all as data arrives, else the view.
 */
export function rangeOf(view: XRange, bounds: XRange): XRange | null {
	const tol = (bounds.x1 - bounds.x0) * 1e-9;
	return view.x0 <= bounds.x0 + tol && view.x1 >= bounds.x1 - tol ? null : view;
}

/** Fixed ends of the y axis, in the units drawn (log10 of the values on a log axis). */
export interface YFixed {
	min?: number;
	max?: number;
}

/**
 * The y domain for data spanning `lo` to `hi`: padded so lines clear the frame, with each fixed
 * end used exactly. A fixed end the data leaves no room for opens the other end by a tenth.
 */
export function yDomain(lo: number, hi: number, { min, max }: YFixed = {}): [number, number] {
	const has = (v: number | undefined): v is number => v != null && Number.isFinite(v);
	let [y0, y1] = niceDomain(has(min) ? min : lo, has(max) ? max : hi);
	if (has(min)) y0 = min;
	if (has(max)) y1 = max;
	if (y1 > y0) return [y0, y1];
	const d = Math.abs(has(min) ? min : has(max) ? max : 0) * 0.1 || 1;
	if (has(min) && !has(max)) return [y0, y0 + d];
	if (has(max) && !has(min)) return [y1 - d, y1];
	return niceDomain(lo, hi);
}
