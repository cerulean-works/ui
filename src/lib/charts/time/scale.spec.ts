import { describe, expect, it } from 'vitest';
import {
	DAY,
	HOUR,
	MINUTE,
	logTicks,
	niceDomain,
	niceTicks,
	stepTicks,
	timeTicks,
	wallTicks
} from './scale.js';

describe('niceTicks', () => {
	it('uses 1, 2 and 5 steps inside the range', () => {
		const t = niceTicks(0, 2600, 5);
		expect(t.step).toBe(500);
		expect(t.values).toEqual([0, 500, 1000, 1500, 2000, 2500]);
	});

	it('handles tiny ranges without float noise', () => {
		expect(niceTicks(0.1, 0.3, 4).values).toEqual([0.1, 0.15, 0.2, 0.25, 0.3]);
	});

	it('gives one tick for an empty or reversed range', () => {
		expect(niceTicks(3, 3).values).toEqual([3]);
		expect(niceTicks(5, 1).values).toEqual([5]);
	});

	it('works below zero', () => {
		expect(niceTicks(-1, 1, 4).values).toEqual([-1, -0.5, 0, 0.5, 1]);
	});
});

describe('stepTicks', () => {
	it('never steps closer than one', () => {
		expect(stepTicks(0, 2, 8)).toEqual({ values: [0, 1, 2], step: 1 });
	});

	it('is niceTicks for long runs', () => {
		expect(stepTicks(0, 250_000, 5).step).toBe(50_000);
	});
});

describe('timeTicks', () => {
	it('steps in round minutes and hours', () => {
		expect(timeTicks(0, 1000 * 1000, 4).step).toBe(5 * MINUTE);
		expect(timeTicks(0, 5 * HOUR, 5).step).toBe(HOUR);
	});

	it('steps in whole days for long spans', () => {
		expect(timeTicks(0, 20 * DAY, 4).step).toBe(5 * DAY);
	});

	it('falls back to decimal milliseconds under a second', () => {
		expect(timeTicks(0, 2000, 4).values).toEqual([0, 500, 1000, 1500, 2000]);
	});
});

describe('wallTicks', () => {
	it("falls on round times of the viewer's clock", () => {
		// 2026-10-20 09:10 to 13:50 UTC, seen from UTC+5:30 (an offset of -330 minutes).
		const lo = Date.UTC(2026, 9, 20, 9, 10);
		const t = wallTicks(lo, lo + 280 * MINUTE, 4, () => -330);
		expect(t.step).toBe(HOUR);
		// 15:00, 16:00... local is 09:30, 10:30... UTC.
		expect(t.values.map((v) => new Date(v).toISOString().slice(11, 16))).toEqual([
			'09:30',
			'10:30',
			'11:30',
			'12:30',
			'13:30'
		]);
	});

	it('puts day ticks on local midnight', () => {
		const lo = Date.UTC(2026, 9, 20);
		const t = wallTicks(lo, lo + 10 * DAY, 4, () => 480);
		expect(t.step).toBe(2 * DAY);
		expect(new Date(t.values[0]).getUTCHours()).toBe(8);
	});

	it('stays on round hours of the clock across a daylight saving change', () => {
		// Berlin: UTC+1 (-60) until 2026-03-29 01:00 UTC, UTC+2 (-120) from then.
		const change = Date.UTC(2026, 2, 29, 1);
		const berlin = (t: number) => (t < change ? -60 : -120);
		const clock = (t: number) => new Date(t - berlin(t) * MINUTE).toISOString().slice(5, 16);
		const lo = Date.UTC(2026, 2, 27, 23);
		const t = wallTicks(lo, Date.UTC(2026, 2, 30, 22), 12, berlin);
		expect(t.step).toBe(6 * HOUR);
		expect(t.values.map(clock)).toEqual([
			'03-28T00:00',
			'03-28T06:00',
			'03-28T12:00',
			'03-28T18:00',
			'03-29T00:00',
			'03-29T06:00',
			'03-29T12:00',
			'03-29T18:00',
			'03-30T00:00',
			'03-30T06:00',
			'03-30T12:00',
			'03-30T18:00',
			'03-31T00:00'
		]);
	});

	it('gives a time the clock skips no tick', () => {
		const change = Date.UTC(2026, 2, 29, 1);
		const berlin = (t: number) => (t < change ? -60 : -120);
		// 01:00 to 04:00 local on the 29th: 02:00 never happens.
		const t = wallTicks(Date.UTC(2026, 2, 29, 0), Date.UTC(2026, 2, 29, 2), 2, berlin);
		expect(t.values).toEqual([Date.UTC(2026, 2, 29, 0), change, Date.UTC(2026, 2, 29, 2)]);
	});
});

describe('logTicks', () => {
	it('places ticks on powers of ten', () => {
		expect(logTicks(-6.2, -3.1)).toEqual({ values: [-6, -5, -4], step: 1 });
	});

	it('thins many decades to at most six, evenly, saying how far apart they are', () => {
		const t = logTicks(-12, 0);
		expect(t.values.length).toBeLessThanOrEqual(6);
		expect(t.values[1] - t.values[0]).toBe(t.step);
		expect(logTicks(-5, 2)).toEqual({ values: [-4, -2, 0, 2], step: 2 });
		expect(logTicks(-9, 9)).toEqual({ values: [-8, -4, 0, 4, 8], step: 4 });
	});

	it('falls back to linear ticks inside one decade', () => {
		expect(logTicks(0.1, 0.9).values.length).toBeGreaterThan(1);
	});
});

describe('niceDomain', () => {
	it('opens up a flat series so it is still drawable', () => {
		expect(niceDomain(5, 5)).toEqual([4.5, 5.5]);
		expect(niceDomain(0, 0)).toEqual([-1, 1]);
	});

	it('keeps peaks and troughs off the frame, padded alike', () => {
		const [lo, hi] = niceDomain(30, 85);
		expect(lo).toBeLessThan(30);
		expect(hi).toBeGreaterThan(85);
		expect(hi - 85).toBeCloseTo(30 - lo, 9);
	});

	it('falls back to 0 to 1 without data', () => {
		expect(niceDomain(Infinity, -Infinity)).toEqual([0, 1]);
	});
});
