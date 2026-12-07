import { describe, expect, it } from 'vitest';
import { Extents, lowerBound, penOffsets, stripsOf, thin } from './lines.js';

describe('stripsOf', () => {
	it('splits at gaps and takes x from the origin', () => {
		const strips = stripsOf([100, 101, 102, 103, 104, 105], [1, 2, NaN, 4, 5, 6], 3, 100);
		expect(strips.map((s) => s.series)).toEqual([3, 3]);
		expect(Array.from(strips[0].points)).toEqual([0, 1, 1, 2]);
		expect(Array.from(strips[1].points)).toEqual([3, 4, 4, 5, 5, 6]);
	});

	it('leaves out points alone between gaps, and infinities', () => {
		expect(stripsOf([0, 1, 2, 3], [NaN, 1, Infinity, 2], 0, 0)).toEqual([]);
		expect(stripsOf([], [], 0, 0)).toEqual([]);
	});

	it('keeps epoch milliseconds exact as offsets', () => {
		const t = Date.UTC(2026, 11, 7);
		const [strip] = stripsOf([t, t + 1, t + 7_200_000], [0, 0, 0], 0, t);
		expect(Array.from(strip.points.filter((_, i) => i % 2 === 0))).toEqual([0, 1, 7_200_000]);
	});
});

describe('thin', () => {
	it('keeps first, lowest, highest and last of each column, in order', () => {
		// Ten points in one column: first 5, low 0 at 3, high 9 at 6, last 4.
		const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
		const y = [5, 4, 3, 0, 2, 6, 9, 7, 1, 4];
		const t = thin(x, y, 0, 10, 1);
		expect(Array.from(t.x)).toEqual([0, 3, 6, 9]);
		expect(Array.from(t.y)).toEqual([5, 0, 9, 4]);
	});

	it('keeps every point when columns outnumber them', () => {
		const t = thin([0, 1, 2], [3, 1, 2], 0, 2, 100);
		expect(Array.from(t.y)).toEqual([3, 1, 2]);
	});

	it('marks each gap once and drops leading gaps', () => {
		const t = thin([0, 1, 2, 3, 4, 5], [NaN, 1, NaN, NaN, 2, 3], 0, 6, 6);
		expect(Array.from(t.y)).toEqual([1, NaN, 2, 3]);
	});

	it('drops points outside the range', () => {
		const t = thin([0, 5, 10, 15], [1, 2, 3, 4], 5, 10, 10);
		expect(Array.from(t.x)).toEqual([5, 10]);
	});

	it('cuts a quarter million points to at most four a column', () => {
		const n = 250_000;
		const x = Float64Array.from({ length: n }, (_, i) => i);
		const y = Float32Array.from({ length: n }, (_, i) => Math.sin(i / 50));
		const t = thin(x, y, 0, n - 1, 2400);
		expect(t.x.length).toBeLessThanOrEqual(4 * 2400);
		const extremes = (v: ArrayLike<number>) => new Extents(v).of(0, v.length - 1);
		expect(extremes(t.y)).toEqual(extremes(y));
	});
});

describe('lowerBound', () => {
	it('finds the first x at or after', () => {
		expect(lowerBound([0, 10, 20], 10)).toBe(1);
		expect(lowerBound([0, 10, 20], 11)).toBe(2);
		expect(lowerBound([0, 10, 20], 99)).toBe(3);
		expect(lowerBound([], 0)).toBe(0);
	});
});

describe('Extents', () => {
	const y = Float32Array.from({ length: 1000 }, (_, i) => i % 300);
	const extents = new Extents(y);
	const brute = (i0: number, i1: number) => {
		const part = Array.from(y.subarray(i0, i1 + 1));
		return [Math.min(...part), Math.max(...part)];
	};

	it('agrees with a scan over any range', () => {
		for (const [i0, i1] of [
			[0, 999],
			[3, 7],
			[250, 770],
			[256, 511],
			[900, 999]
		])
			expect(extents.of(i0, i1)).toEqual(brute(i0, i1));
	});

	it('clips the range to the series and skips gaps', () => {
		expect(extents.of(-10, 5)).toEqual([0, 5]);
		const gappy = new Extents([NaN, 3, Infinity, 1]);
		expect(gappy.of(0, 3)).toEqual([1, 3]);
		expect(new Extents([NaN]).of(0, 0)).toEqual([Infinity, -Infinity]);
	});
});

describe('penOffsets', () => {
	it('draws once where a device pixel is already wide enough', () => {
		expect(penOffsets(1)).toEqual([[0, 0]]);
	});

	it('widens to 1.5 CSS pixels with a plus of passes a device pixel apart', () => {
		expect(penOffsets(2)).toEqual([
			[0, 0],
			[1, 0],
			[-1, 0],
			[0, 1],
			[0, -1]
		]);
		const dense = penOffsets(3);
		expect(dense).toHaveLength(9);
		expect(Math.max(...dense.map(([dx]) => dx))).toBe(1.75);
	});
});
