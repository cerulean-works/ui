import { describe, expect, it } from 'vitest';
import { fitRows, nearestIndex, pointAt, readAt, readoutSide, snapX, stepX } from './readout.js';

describe('nearestIndex', () => {
	const xs = [0, 10, 20, 30];

	it('finds the nearest point, the earlier one on a tie', () => {
		expect(nearestIndex(xs, 12)).toBe(1);
		expect(nearestIndex(xs, 18)).toBe(2);
		expect(nearestIndex(xs, 15)).toBe(1);
		expect(nearestIndex(xs, 20)).toBe(2);
	});

	it('clamps past the ends and is -1 without points', () => {
		expect(nearestIndex(xs, -100)).toBe(0);
		expect(nearestIndex(xs, 1e9)).toBe(3);
		expect(nearestIndex([], 5)).toBe(-1);
		expect(nearestIndex([7], 5)).toBe(0);
	});

	it('works on typed arrays of a million points', () => {
		const big = Float64Array.from({ length: 1_000_000 }, (_, i) => i * 2);
		expect(nearestIndex(big, 1_234_567)).toBe(617_283);
	});
});

describe('pointAt', () => {
	const s = { x: [100, 200, 300], y: [1, 2, 3] };

	it('reads inside the span at the nearest point', () => {
		expect(pointAt(s, 240, 1)).toBe(1);
	});

	it('reads past the ends only within the tolerance', () => {
		expect(pointAt(s, 305, 10)).toBe(2);
		expect(pointAt(s, 350, 10)).toBe(-1);
		expect(pointAt({ x: [], y: [] }, 0, 10)).toBe(-1);
	});
});

describe('snapX', () => {
	it('moves to the nearest logged point of any series', () => {
		const a = { x: [0, 60, 120], y: [1, 1, 1] };
		const b = { x: [0, 45, 90], y: [1, 1, 1] };
		expect(snapX([a, b], 50, 1)).toBe(45);
		expect(snapX([a, b], 58, 1)).toBe(60);
	});

	it('stays put where nothing reads', () => {
		expect(snapX([{ x: [0, 10], y: [1, 2] }], 500, 1)).toBe(500);
	});
});

describe('stepX', () => {
	const a = { x: [0, 10, 20, 30], y: [1, 1, 1, 1] };
	const b = { x: [5, 25], y: [1, 1] };

	it('moves to the next point any series logged, either way', () => {
		expect(stepX([a, b], 10, 1)).toBe(20);
		expect(stepX([a, b], 0, 1)).toBe(5);
		expect(stepX([a, b], 20, -1)).toBe(10);
		expect(stepX([a, b], 25, -1)).toBe(20);
	});

	it('skips points closer than `by` in dense data', () => {
		expect(stepX([a, b], 0, 12)).toBe(20);
		expect(stepX([a, b], 30, -12)).toBe(10);
	});

	it('is null past the last point', () => {
		expect(stepX([a, b], 30, 1)).toBeNull();
		expect(stepX([a, b], 0, -1)).toBeNull();
		expect(stepX([], 0, 1)).toBeNull();
	});
});

describe('readAt', () => {
	const a = { x: [0, 10, 20], y: [1, 5, 3] };
	const b = { x: [0, 10, 20], y: [2, 9, NaN] };
	const short = { x: [0, 5], y: [7, 8] };

	it('reads every series, highest first', () => {
		const r = readAt([a, b], 10, 1);
		expect(r.map((p) => [p.series, p.y])).toEqual([
			[1, 9],
			[0, 5]
		]);
	});

	it('skips gaps and series that ended before the cursor', () => {
		expect(readAt([a, b, short], 20, 1).map((p) => p.series)).toEqual([0]);
	});

	it('keeps series order between equal values', () => {
		expect(readAt([a, a], 0, 1).map((p) => p.series)).toEqual([0, 1]);
	});
});

describe('fitRows', () => {
	it('lists everything that fits', () => {
		expect(fitRows(5, 8)).toEqual({ rows: 5, more: 0 });
	});

	it('leaves a row for how many more there are', () => {
		expect(fitRows(40, 8)).toEqual({ rows: 7, more: 33 });
		expect(fitRows(3, 1)).toEqual({ rows: 1, more: 2 });
	});
});

describe('readoutSide', () => {
	it('sits away from the half the pointer is in', () => {
		expect(readoutSide(0.8)).toBe('left');
		expect(readoutSide(0.2)).toBe('right');
	});
});
