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
import { words } from '../../words/index.js';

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
function si(v: number, digits: number) {
	const a = Math.abs(v);
	for (const u of SI) if (a >= u.v) return `${+(v / u.v).toPrecision(digits)}${u.s}`;
	return String(+v.toPrecision(digits));
}

/** Decimals that write ticks `step` apart exactly: 1 for 0.5, 2 for 0.25, 8 for 5e-8. */
function tickDecimals(step: number) {
	const [mantissa, exponent] = (+step.toPrecision(12)).toExponential().split('e');
	return Math.min(20, Math.max(0, (mantissa.split('.')[1]?.length ?? 0) - Number(exponent)));
}

/**
 * A tick `v` written short with a k, M, B or T suffix and the decimals that keep it apart
 * from the ticks `step` away: `250k`, `1.25M`, `1.231M`. Null when ticks are under a thousand
 * apart, or the suffix would need more than three decimals: such ticks read best in full
 * (`250,150` beside `250,200`, not `250.15k`).
 */
function siTick(v: number, step: number): string | null {
	const unit = SI.find((u) => Math.abs(v) >= u.v);
	if (!unit) return String(v);
	const decimals = tickDecimals(step / unit.v);
	return step < 1000 || decimals > 3 ? null : `${+(v / unit.v).toFixed(decimals)}${unit.s}`;
}

/** A tick as an exponent, with the mantissa digits that keep it apart from ticks `step` away. */
const expoTick = (v: number, step: number) =>
	expo(v, Math.max(0, Math.floor(Math.log10(Math.abs(v))) - Math.floor(Math.log10(step))));

/**
 * A y tick: as many decimals as the spacing needs, k and M past 10,000, exponents when tiny.
 * Ticks `step` apart always read apart: `10,002` is `10002`, not `10k`.
 */
export function formatTick(v: number, step: number): string {
	if (v === 0) return '0';
	const a = Math.abs(v);
	if (a < 1e-3 || a >= 1e15) return expoTick(v, step);
	return (a >= 1e4 && siTick(v, step)) || v.toFixed(tickDecimals(step));
}

/**
 * A tick of a log axis at log10 value `e`, `step` (in log10 units) from the next: `0.01`, `1`,
 * `100`, `10k`, or `1e-6` past those. Ticks inside one decade get the figures that tell them
 * apart.
 */
export function formatLogTick(e: number, step: number): string {
	const v = 10 ** e;
	if (Number.isInteger(e) && (e < -3 || e > 12)) return `1e${e}`;
	// Ticks `step` apart differ by a factor of 10^step, about 1 + 2.3 step when it is small.
	const digits = Math.max(2, Math.ceil(1 - Math.log10(step * Math.LN10)));
	return v < 1e-3 ? expo(v, digits - 1) : v >= 1e4 ? si(v, digits) : String(+v.toPrecision(digits));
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

const pad = (n: number, width = 2) => String(n).padStart(width, '0');

/** The parts of a time on the viewer's clock. */
function local(t: number) {
	const d = new Date(t);
	return {
		// `Intl` throws on a time past what a date holds.
		day: Number.isNaN(t) || Number.isNaN(+d) ? '–' : words().day(d),
		time: `${pad(d.getHours())}:${pad(d.getMinutes())}`,
		seconds: pad(d.getSeconds()),
		ms: pad(d.getMilliseconds(), 3),
		midnight: !d.getHours() && !d.getMinutes() && !d.getSeconds() && !d.getMilliseconds()
	};
}

/**
 * An x tick, `step` apart from the next. Times read `14:30` (`14:30:15` for ticks seconds
 * apart, `15.250` under a second), and the date (`Dec 07`) at midnight and for ticks days
 * apart; steps read `1,200`, and `250k` or `1.2M` from 10,000 or when ticks are thousands
 * apart, in full (`250,150`) when the short form would not tell neighbouring ticks apart.
 */
export function formatXTick(kind: XKind, v: number, step: number): string {
	if (kind === 'step') {
		const short = Math.abs(v) >= 1e4 || step >= 1000 ? siTick(v, step) : null;
		return short ?? group(String(Math.round(v)));
	}
	const t = local(v);
	if (step >= DAY || t.midnight) return t.day;
	if (step < SECOND) return `${t.seconds}.${t.ms}`;
	return step < MINUTE ? `${t.time}:${t.seconds}` : t.time;
}

/** Where the cursor is, for the readout's header: `Step 1,200` or `Dec 07 14:03:05`. */
export function formatX(kind: XKind, v: number): string {
	if (kind === 'step') return words().step(group(String(Math.round(v))));
	const t = local(v);
	return `${t.day} ${t.time}:${t.seconds}`;
}
