/**
 * What a TimeChart's axes say: which ticks an axis gets and how ticks and readout values are
 * written. Ported from flock's chart axes and number formats, without its metric definitions.
 */
import {
	DAY,
	MINUTE,
	SECOND,
	logTicks,
	niceTicks,
	stepTicks,
	wallTicks,
	type Ticks
} from './scale.js';

/** What x is: times (ms since the epoch) or steps (whole numbers). */
export type XKind = 'time' | 'step';

/** Ticks for the x axis between `x0` and `x1`, about `count` of them. */
export function xTicks(kind: XKind, x0: number, x1: number, count: number): Ticks {
	return kind === 'time' ? wallTicks(x0, x1, count) : stepTicks(x0, x1, count);
}

/** Ticks for the y axis; on a log axis `y0` and `y1` are log10 of the values. */
export function yTicks(y0: number, y1: number, log: boolean, count: number): Ticks {
	return log ? logTicks(y0, y1) : niceTicks(y0, y1, count);
}

const group = (s: string) => s.replace(/\B(?=(\d{3})+(?!\d))/g, ',');

/** `v` with `digits` decimals in its mantissa, written short: `3e-4`, `1.5e9`. */
function expo(v: number, digits: number) {
	return v
		.toExponential(digits)
		.replace(/\.?0+e/, 'e')
		.replace('e+', 'e');
}

const SI = [
	{ v: 1e12, s: 'T' },
	{ v: 1e9, s: 'B' },
	{ v: 1e6, s: 'M' },
	{ v: 1e3, s: 'k' }
];

/** `v` to `digits` significant figures with a k, M, B or T suffix: `250k`, `1.2M`. */
function si(v: number, digits = 3) {
	const a = Math.abs(v);
	for (const u of SI) if (a >= u.v) return `${+(v / u.v).toPrecision(digits)}${u.s}`;
	return String(+v.toPrecision(digits));
}

/** Decimals that write ticks `step` apart exactly: 1 for 0.5, 2 for 0.25, at most 6. */
const tickDecimals = (step: number) =>
	Math.min(6, String(+step.toPrecision(12)).split('.')[1]?.length ?? 0);

/** A y tick: as many decimals as the spacing needs, k and M past 10,000, exponents when tiny. */
export function formatTick(v: number, step: number): string {
	if (v === 0) return '0';
	const a = Math.abs(v);
	if (a < 1e-3 || a >= 1e15) return expo(v, 1);
	if (a >= 1e4) return si(v, 3);
	return v.toFixed(tickDecimals(step));
}

/** A tick of a log axis at log10 value `e`: `0.01`, `1`, `100`, `10k`, or `1e-6` past those. */
export function formatLogTick(e: number): string {
	const v = 10 ** e;
	if (Number.isInteger(e) && (e < -3 || e > 12)) return `1e${e}`;
	return v < 1e-3 ? expo(v, 1) : v >= 1e4 ? si(v, 2) : String(+v.toPrecision(2));
}

/** A value for the readout: four significant figures, grouped, exponents when very small or big. */
export function formatNumber(v: number): string {
	if (Number.isNaN(v)) return '–';
	if (!Number.isFinite(v)) return v > 0 ? '∞' : '-∞';
	if (v === 0) return '0';
	const a = Math.abs(v);
	if (Number.isInteger(v) && a < 1e15) return group(String(v));
	if (a >= 1e9 || a < 1e-4) return expo(v, 3);
	const s = String(+v.toPrecision(4));
	const dot = s.indexOf('.');
	return dot === -1 ? group(s) : group(s.slice(0, dot)) + s.slice(dot);
}

/**
 * A formatter that writes a column of readout values one way: `formatNumber` alone writes
 * `0.0003` beside `6e-5`, so when any of `values` needs an exponent, every fraction under 0.01
 * gets one (`3e-4`, `6e-5`).
 */
export function numberFormat(values: Iterable<number>): (v: number) => string {
	for (const v of values) {
		if (Number.isFinite(v) && v !== 0 && Math.abs(v) < 1e-4)
			return (x) =>
				Number.isFinite(x) && x !== 0 && Math.abs(x) < 0.01 ? expo(x, 3) : formatNumber(x);
	}
	return formatNumber;
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The parts of a time on the viewer's clock. */
function local(t: number) {
	const d = new Date(t);
	return {
		day: `${MONTHS[d.getMonth()]} ${pad(d.getDate())}`,
		time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
		seconds: pad(d.getSeconds()),
		ms: pad(d.getMilliseconds(), 3),
		midnight: !d.getHours() && !d.getMinutes() && !d.getSeconds() && !d.getMilliseconds()
	};
}

/**
 * An x tick, `step` apart from the next. Times read `14:30` (`14:30:15` for ticks seconds
 * apart, `15.250` under a second), and the date (`Dec 07`) at midnight and for ticks days
 * apart; steps read `1,200`, and `250k` from 10,000 or when ticks are thousands apart.
 */
export function formatXTick(kind: XKind, v: number, step: number): string {
	if (kind === 'step')
		return Math.abs(v) >= 1e4 || step >= 1000 ? si(v, 3) : group(String(Math.round(v)));
	const t = local(v);
	if (step >= DAY || t.midnight) return t.day;
	if (step < SECOND) return `${t.seconds}.${t.ms}`;
	return step < MINUTE ? `${t.time}:${t.seconds}` : t.time;
}

/** Where the cursor is, for the readout's header: `Step 1,200` or `Dec 07 14:03:05`. */
export function formatX(kind: XKind, v: number): string {
	if (kind === 'step') return `Step ${group(String(Math.round(v)))}`;
	const t = local(v);
	return `${t.day} ${t.time}:${t.seconds}`;
}
