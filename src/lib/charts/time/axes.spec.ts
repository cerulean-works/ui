import { describe, expect, it } from 'vitest';
import {
	formatLogTick,
	formatNumber,
	formatTick,
	formatX,
	formatXTick,
	numberFormat,
	xTicks,
	yTicks
} from './axes.js';
import { DAY, HOUR, SECOND } from './scale.js';

describe('xTicks', () => {
	it('puts time axes on round times and step axes on whole numbers', () => {
		const lo = new Date(2026, 11, 7, 9, 10).getTime();
		const t = xTicks('time', lo, lo + 4 * HOUR, 4);
		expect(t.step).toBe(HOUR);
		expect(new Date(t.values[0]).getMinutes()).toBe(0);
		expect(xTicks('step', 0, 3, 10)).toEqual({ values: [0, 1, 2, 3], step: 1 });
	});
});

describe('yTicks', () => {
	it('is linear or on powers of ten', () => {
		expect(yTicks(0, 1, false, 4).values).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
		expect(yTicks(-3.5, -0.2, true, 4).values).toEqual([-3, -2, -1]);
	});
});

describe('formatTick', () => {
	it('shows the decimals the spacing needs', () => {
		expect(formatTick(0.25, 0.25)).toBe('0.25');
		expect(formatTick(2, 0.5)).toBe('2.0');
		expect(formatTick(1500, 500)).toBe('1500');
	});

	it('shortens big numbers and writes tiny ones as exponents', () => {
		expect(formatTick(250_000, 50_000)).toBe('250k');
		expect(formatTick(0.0002, 0.0001)).toBe('2e-4');
		expect(formatTick(0, 1)).toBe('0');
	});

	it('writes neighbouring ticks apart however far in the axis is zoomed', () => {
		for (const [lo, hi] of [
			[10_000, 10_010],
			[250_100, 250_400],
			[1_230_000, 1_236_000],
			[1.2e9, 1.2e9 + 5000],
			[0.5, 0.5000004],
			[1.0e-4, 1.1e-4],
			[2e15, 2.001e15]
		]) {
			const t = yTicks(lo, hi, false, 6);
			const text = t.values.map((v) => formatTick(v, t.step));
			expect(new Set(text).size, text.join(' ')).toBe(text.length);
		}
		expect(formatTick(10_002, 2)).toBe('10002');
		expect(formatTick(1_232_000, 1000)).toBe('1.232M');
		expect(formatTick(1.02e-4, 2e-6)).toBe('1.02e-4');
	});
});

describe('formatLogTick', () => {
	it('writes powers of ten plainly near one and as exponents far from it', () => {
		expect([-2, 0, 2, 4].map((e) => formatLogTick(e, 1))).toEqual(['0.01', '1', '100', '10k']);
		expect(formatLogTick(-6, 1)).toBe('1e-6');
	});

	it('tells ticks inside one decade apart', () => {
		const t = yTicks(4, 4.05, true, 6);
		const text = t.values.map((e) => formatLogTick(e, t.step));
		expect(new Set(text).size, text.join(' ')).toBe(text.length);
	});
});

describe('formatNumber', () => {
	it('keeps four significant figures and groups thousands', () => {
		expect(formatNumber(0.512345)).toBe('0.5123');
		expect(formatNumber(1234567)).toBe('1,234,567');
		expect(formatNumber(12345.678)).toBe('12,350');
	});

	it('writes the edge cases', () => {
		expect(formatNumber(NaN)).toBe('–');
		expect(formatNumber(-Infinity)).toBe('-∞');
		expect(formatNumber(3e-5)).toBe('3e-5');
		expect(formatNumber(0)).toBe('0');
	});
});

describe('numberFormat', () => {
	it('writes a column with exponents when any value needs one', () => {
		const f = numberFormat([2.413e-4, 7.329e-5]);
		expect([2.413e-4, 7.329e-5, 0.5].map(f)).toEqual(['2.413e-4', '7.329e-5', '0.5']);
	});

	it('is formatNumber otherwise', () => {
		expect(numberFormat([0.0003, 2])(0.0003)).toBe('0.0003');
	});
});

describe('formatXTick', () => {
	const at = (h: number, m = 0, s = 0, ms = 0) => new Date(2026, 11, 7, h, m, s, ms).getTime();

	it('writes clock times at the precision of the spacing', () => {
		expect(formatXTick('time', at(14, 30), HOUR)).toBe('14:30');
		expect(formatXTick('time', at(14, 30, 15), 15 * SECOND)).toBe('14:30:15');
		expect(formatXTick('time', at(14, 30, 15, 250), 250)).toBe('15.250');
	});

	it('writes the date at midnight and for day ticks', () => {
		expect(formatXTick('time', at(0), HOUR)).toBe('Dec 07');
		expect(formatXTick('time', at(14), DAY)).toBe('Dec 07');
	});

	it('writes steps grouped, and short past ten thousand', () => {
		expect(formatXTick('step', 1200, 200)).toBe('1,200');
		expect(formatXTick('step', 250_000, 50_000)).toBe('250k');
		// One axis reads one way: 5k beside 10k, not 5,000.
		expect(formatXTick('step', 5000, 5000)).toBe('5k');
	});

	it('writes neighbouring step ticks apart however far in the axis is zoomed', () => {
		expect(formatXTick('step', 250_150, 50)).toBe('250,150');
		expect(formatXTick('step', 1_250_000, 50_000)).toBe('1.25M');
		for (const [lo, hi] of [
			[250_100, 250_400],
			[1_230_000, 1_236_000],
			[1_000_000, 1_000_020],
			[0, 16_000_000]
		]) {
			const t = xTicks('step', lo, hi, 8);
			const text = t.values.map((v) => formatXTick('step', v, t.step));
			expect(new Set(text).size, text.join(' ')).toBe(text.length);
		}
	});
});

describe('formatX', () => {
	it('names the step or gives the full time', () => {
		expect(formatX('step', 1200.4)).toBe('Step 1,200');
		expect(formatX('time', new Date(2026, 11, 7, 14, 3, 5).getTime())).toBe('Dec 07 14:03:05');
	});
});
