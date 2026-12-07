/**
 * Where ticks go and how far a domain reaches, ported from flock's chart engine. Times are in
 * milliseconds since the epoch, as `Date.now()` gives them.
 */

/** Tick values, ascending, and the spacing between them. */
export interface Ticks {
	values: number[];
	step: number;
}

export const SECOND = 1000;
export const MINUTE = 60 * SECOND;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

/** "Nice" linear ticks covering [lo, hi], about `count` of them, spaced 1, 2 or 5 times 10^n. */
export function niceTicks(lo: number, hi: number, count = 4): Ticks {
	if (!(hi > lo)) return { values: [lo], step: 1 };
	const raw = (hi - lo) / count;
	const magnitude = 10 ** Math.floor(Math.log10(raw));
	const norm = raw / magnitude;
	const step = (norm < 1.5 ? 1 : norm < 3 ? 2 : norm < 7 ? 5 : 10) * magnitude;
	return ticksEvery(lo, hi, step);
}

/**
 * Ticks for an axis of whole numbers (steps): as `niceTicks`, but never closer than 1, so a
 * narrow range is not labelled `0 0 0 1 1 1`.
 */
export function stepTicks(lo: number, hi: number, count = 4): Ticks {
	const ticks = niceTicks(lo, hi, count);
	return ticks.step >= 1 || !(hi > lo) ? ticks : ticksEvery(lo, hi, 1);
}

function ticksEvery(lo: number, hi: number, step: number): Ticks {
	const values: number[] = [];
	const start = Math.ceil(lo / step - 1e-9);
	for (let i = start; i * step <= hi + step * 1e-9; i++) values.push(+(i * step).toPrecision(12));
	return { values, step };
}

/** Tick spacings of a time axis: round seconds, minutes and hours. */
const TIME_STEPS = [1, 2, 5, 10, 15, 30]
	.map((s) => s * SECOND)
	.concat([1, 2, 5, 10, 15, 30].map((m) => m * MINUTE))
	.concat([1, 2, 3, 6, 12, 24].map((h) => h * HOUR));

/** Ticks for a span of time, on round seconds, minutes and hours; days step like `niceTicks`. */
export function timeTicks(lo: number, hi: number, count = 4): Ticks {
	const raw = (hi - lo) / count;
	if (!(raw >= SECOND)) return niceTicks(lo, hi, count);
	const step =
		TIME_STEPS.find((s) => s >= raw / 1.5) ?? niceTicks(0, (hi - lo) / DAY, count).step * DAY;
	return ticksEvery(lo, hi, step);
}

/** The viewer's clock: its offset from UTC at `t`, in minutes, as `Date.getTimezoneOffset`. */
const localOffset = (t: number) => new Date(t).getTimezoneOffset();

/**
 * Ticks for an axis of times, on round times of the viewer's clock: `offset` gives its offset
 * from UTC at a time, in minutes as `Date.getTimezoneOffset` does (positive west of UTC), so
 * hour ticks in India land on the half hour of UTC and day ticks on local midnight. Ticks are
 * placed on the clock, not every so many hours, so they stay on round hours across a daylight
 * saving change; a time the clock skips gets no tick.
 */
export function wallTicks(lo: number, hi: number, count = 4, offset = localOffset): Ticks {
	const wall = (t: number) => t - offset(t) * MINUTE;
	const { values, step } = timeTicks(wall(lo), wall(hi), count);
	const times: number[] = [];
	for (const w of values) {
		// The offset at the wall time is a guess; the one at the time it gives is the answer.
		const t = w + offset(w + offset(w) * MINUTE) * MINUTE;
		if (wall(t) === w && t >= lo && t <= hi) times.push(t);
	}
	return { values: times, step };
}

/**
 * Ticks for a log10 axis whose domain is given in log10 units: on powers of ten, at most six,
 * on every decade, every second or every third... counted from 10^0, so they stay evenly spaced.
 */
export function logTicks(lo: number, hi: number): Ticks {
	const first = Math.ceil(lo);
	const last = Math.floor(hi);
	if (last - first < 1) return niceTicks(lo, hi, 3);
	const every = Math.ceil((last - first + 1) / 6);
	const values: number[] = [];
	for (let e = Math.ceil(first / every) * every; e <= last; e += every) values.push(e);
	if (values.length < 2) return niceTicks(lo, hi, 3);
	return { values, step: every };
}

/** A data extent padded so lines never touch the plot's frame; a flat one opened up around it. */
export function niceDomain(lo: number, hi: number): [number, number] {
	if (!Number.isFinite(lo) || !Number.isFinite(hi)) return [0, 1];
	if (hi - lo <= Math.abs(hi) * 1e-9) {
		const d = Math.abs(hi) * 0.1 || 1;
		return [lo - d, hi + d];
	}
	const pad = (hi - lo) * 0.04;
	return [lo - pad, hi + pad];
}
