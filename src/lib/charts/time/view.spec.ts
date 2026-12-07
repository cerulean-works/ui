import { describe, expect, it } from 'vitest';
import { MAX_ZOOM, clampRange, extentOf, panBy, rangeOf, yDomain, zoomAt } from './view.js';

const bounds = { x0: 0, x1: 1000 };

describe('extentOf', () => {
	it('spans every series from its first x to its last', () => {
		expect(extentOf([{ x: [10, 20] }, { x: [5, 15] }, { x: [] }])).toEqual({ x0: 5, x1: 20 });
	});

	it('widens a single x and is null without any', () => {
		expect(extentOf([{ x: [7] }])).toEqual({ x0: 6.5, x1: 7.5 });
		expect(extentOf([])).toBeNull();
		expect(extentOf([{ x: [] }])).toBeNull();
	});
});

describe('zoomAt', () => {
	it('keeps the x under the pointer in place', () => {
		const r = zoomAt({ x0: 0, x1: 1000 }, 250, 0.5, bounds);
		expect(r).toEqual({ x0: 125, x1: 625 });
		expect((250 - r.x0) / (r.x1 - r.x0)).toBe(0.25);
	});

	it('zooms out no further than the data, sliding back inside it', () => {
		expect(zoomAt({ x0: 800, x1: 1000 }, 1000, 3, bounds)).toEqual({ x0: 400, x1: 1000 });
		expect(zoomAt({ x0: 100, x1: 600 }, 300, 10, bounds)).toEqual(bounds);
	});

	it('zooms in no closer than MAX_ZOOM', () => {
		const r = zoomAt({ x0: 400, x1: 600 }, 500, 1e-9, bounds);
		expect(r.x1 - r.x0).toBeCloseTo(1000 / MAX_ZOOM, 9);
		expect((r.x0 + r.x1) / 2).toBeCloseTo(500, 9);
	});
});

describe('panBy', () => {
	it('moves the window by dx', () => {
		expect(panBy({ x0: 100, x1: 200 }, 50, bounds)).toEqual({ x0: 150, x1: 250 });
	});

	it('stops at either end without shrinking', () => {
		expect(panBy({ x0: 100, x1: 200 }, -500, bounds)).toEqual({ x0: 0, x1: 100 });
		expect(panBy({ x0: 800, x1: 900 }, 500, bounds)).toEqual({ x0: 900, x1: 1000 });
	});
});

describe('clampRange', () => {
	it('fits a range wider than the data to the data', () => {
		expect(clampRange({ x0: -50, x1: 2000 }, bounds)).toEqual(bounds);
	});
});

describe('rangeOf', () => {
	it('is null for the whole data, so a reset reads as one', () => {
		expect(rangeOf(bounds, bounds)).toBeNull();
		expect(rangeOf({ x0: 0, x1: 999 }, bounds)).toEqual({ x0: 0, x1: 999 });
	});
});

describe('yDomain', () => {
	it('pads the data extent', () => {
		const [y0, y1] = yDomain(0, 100);
		expect(y0).toBeLessThan(0);
		expect(y1).toBeGreaterThan(100);
	});

	it('uses fixed ends exactly and pads only the free one', () => {
		expect(yDomain(10, 90, { min: 0, max: 128 })).toEqual([0, 128]);
		const [y0, y1] = yDomain(10, 90, { min: 0 });
		expect(y0).toBe(0);
		expect(y1).toBeGreaterThan(90);
	});

	it('opens a fixed end the data leaves no room for', () => {
		expect(yDomain(-5, -1, { min: 0 })).toEqual([0, 1]);
		expect(yDomain(200, 300, { max: 100 })).toEqual([90, 100]);
		expect(yDomain(10, 90, { min: 5, max: 5 })[1]).toBeGreaterThan(5);
	});
});
