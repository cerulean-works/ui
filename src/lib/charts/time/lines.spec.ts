import { describe, expect, it } from 'vitest';
import {
	areaPath,
	CHUNK,
	Extents,
	firstDescent,
	layersOf,
	levelCount,
	levelFor,
	lowerBound,
	penOffsets,
	stripsOf,
	thin
} from './lines.js';

describe('stripsOf', () => {
	it("splits at gaps and takes x from each strip's first x", () => {
		const strips = stripsOf([100, 101, 102, 103, 104, 105], [1, 2, NaN, 4, 5, 6], {
			series: 3
		});
		expect(strips.map((s) => s.series)).toEqual([3, 3]);
		expect(Array.from(strips[0].points)).toEqual([0, 1, 1, 2]);
		expect(Array.from(strips[1].points)).toEqual([0, 4, 1, 5, 2, 6]);
		expect([strips[1].x0, strips[1].x1]).toEqual([103, 105]);
	});

	it('leaves out points alone between gaps, and infinities', () => {
		expect(stripsOf([0, 1, 2, 3], [NaN, 1, Infinity, 2], { series: 0 })).toEqual([]);
		expect(stripsOf([], [], { series: 0 })).toEqual([]);
	});

	it('keeps epoch milliseconds exact as offsets', () => {
		const t = Date.UTC(2026, 11, 7);
		const [strip] = stripsOf([t, t + 1, t + 7_200_000], [0, 0, 0], { series: 0 });
		expect(Array.from(strip.points.filter((_, i) => i % 2 === 0))).toEqual([0, 1, 7_200_000]);
	});
});

describe('stripsOf in chunks', () => {
	it('cuts long runs into pieces that share their ends, so the line stays joined', () => {
		const x = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9];
		const strips = stripsOf(x, x, { series: 0, chunk: 4 });
		expect(strips.map((s) => [s.x0, s.x1])).toEqual([
			[0, 3],
			[3, 6],
			[6, 9]
		]);
	});
});

describe('levels', () => {
	it('makes thinned copies only while they are under half the points', () => {
		expect(levelCount(240, 2400)).toBe(0);
		expect(levelCount(250_000, 2400)).toBe(2);
	});

	it('picks the coarsest copy no wider than a device pixel, then the points', () => {
		// Copies made for a 2400-pixel plot, two of them.
		const at = (span: number, width = 2400) => levelFor(1000, span, width, 2400, 2);
		expect(at(1000)).toBe(0);
		expect(at(500)).toBe(1);
		expect(at(250)).toBe(1);
		expect(at(100)).toBe(2);
		expect(at(1)).toBe(2);
		// A plot resized twice as wide needs a copy four times finer at the same view.
		expect(at(1000, 4800)).toBe(1);
	});

	it('layers a series as its copies, then its points in chunks', () => {
		const n = 50_000;
		const x = Float64Array.from({ length: n }, (_, i) => i);
		const strips = layersOf(x, x, 0, { x0: 0, x1: n - 1, columns: 100, levels: 2 });
		const by = (level: number) => strips.filter((s) => s.level === level);
		expect(by(0)).toHaveLength(1);
		expect(by(0)[0].points.length / 2).toBeLessThanOrEqual(400);
		expect(by(1)[0].points.length / 2).toBeLessThanOrEqual(1600);
		expect(by(2)).toHaveLength(Math.ceil((n - 1) / (CHUNK - 1)));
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

describe('firstDescent', () => {
	it('finds where x goes back, as when a resumed run logs steps again', () => {
		expect(firstDescent([0, 1, 2, 5000, 4000, 4001])).toBe(4);
		expect(firstDescent([0, 1, 1, 2])).toBe(-1);
		expect(firstDescent([])).toBe(-1);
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

describe('areaPath', () => {
	const id = (v: number) => v;
	const x = [0, 1, 2, 3, 4];

	it('closes each run between gaps down to the floor', () => {
		const d = areaPath(x, [1, 2, NaN, 3, 4], { x0: 0, x1: 4, columns: 100 }, id, id, 10);
		expect(d).toBe('M0,10L0,1L1,2L1,10ZM3,10L3,3L4,4L4,10Z');
	});

	it('draws nothing for a lone point or no room', () => {
		expect(areaPath([0], [1], { x0: 0, x1: 1, columns: 100 }, id, id, 10)).toBe('');
		expect(areaPath(x, [1, 2, 3, 4, 5], { x0: 0, x1: 4, columns: 0 }, id, id, 10)).toBe('');
	});

	it('keeps one point past each edge of the view and no more', () => {
		const d = areaPath(x, [1, 2, 3, 4, 5], { x0: 1.5, x1: 2.5, columns: 100 }, id, id, 10);
		expect(d).toBe('M1,10L1,2L2,3L3,4L3,10Z');
	});
});
