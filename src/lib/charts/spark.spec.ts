import { describe, expect, it } from 'vitest';
import { SPARK_COLUMNS, sparkGeometry } from './spark.js';

describe('sparkGeometry', () => {
	it('spans the values from the least at the bottom to the greatest at the top', () => {
		const g = sparkGeometry([0, 5, 10]);
		expect(g.line).toBe('M0,100L50,50L100,0');
		expect(g.area).toBe('M0,100L0,100L50,50L100,0L100,100Z');
		expect(g.end).toEqual([100, 0]);
	});

	it('draws nothing without a value', () => {
		const none = { line: '', tail: '', area: '', end: null };
		expect(sparkGeometry([])).toEqual(none);
		expect(sparkGeometry([null, undefined, NaN])).toEqual(none);
	});

	it('spans only the stretch that has values', () => {
		expect(sparkGeometry([null, null, 1, 3, null]).line).toBe('M0,100L100,0');
	});

	it('keeps gaps as gaps, with a wash only under runs of two or more', () => {
		const g = sparkGeometry([1, 2, null, 3, Infinity, 1, 2]);
		expect(g.line).toBe('M0,100L16.67,50M50,0h0.01M83.33,100L100,50');
		expect(g.area.match(/Z/g)).toHaveLength(2);
	});

	it('puts a flat line and a single value at mid-height', () => {
		expect(sparkGeometry([4, 4, 4]).line).toBe('M0,50L50,50L100,50');
		expect(sparkGeometry([7]).end).toEqual([50, 50]);
	});

	it('scales from a fixed min and max, holding values outside at the edge', () => {
		expect(sparkGeometry([0, 128, 300], { min: 0, max: 256 }).line).toBe('M0,100L50,50L100,0');
	});

	it('lays a flat line on the floor when min pins it, and on the ceiling when max does', () => {
		expect(sparkGeometry([0, 0], { min: 0 }).line).toBe('M0,100L100,100');
		expect(sparkGeometry([9, 9], { max: 9 }).line).toBe('M0,0L100,0');
	});

	it('ends on the newest value past the column count', () => {
		const values: number[] = Array.from({ length: SPARK_COLUMNS * 4 }, (_, i) =>
			i % 4 === 1 ? 10 : 0
		);
		values[values.length - 1] = 5;
		const g = sparkGeometry(values);
		expect(g.end).toEqual([100, 50]);
	});

	it('scales from zero with only min given', () => {
		expect(sparkGeometry([5, 10], { min: 0 }).line).toBe('M0,50L100,0');
	});

	it('keeps the least and greatest value of each column past the column count', () => {
		const values = Array.from({ length: SPARK_COLUMNS * 10 }, () => 1);
		values[1234] = 50;
		values[1500] = -50;
		const g = sparkGeometry(values);
		const ys = [...g.line.matchAll(/,(-?[\d.]+)/g)].map((m) => Number(m[1]));
		expect(ys).toContain(0);
		expect(ys).toContain(100);
		expect(ys.length).toBeLessThanOrEqual(SPARK_COLUMNS * 4);
	});

	it('draws in a box of any size', () => {
		const g = sparkGeometry([0, 5, 10], { width: 200, height: 40 });
		expect(g.line).toBe('M0,40L100,20L200,0');
		expect(g.area).toBe('M0,40L0,40L100,20L200,0L200,40Z');
		expect(g.end).toEqual([200, 0]);
	});

	it('places values along x by their own positions', () => {
		expect(sparkGeometry([0, 5, 10], { x: [0, 90, 100] }).line).toBe('M0,100L90,50L100,0');
		// x spans the stretch with values only.
		expect(sparkGeometry([null, 0, 10], { x: [0, 50, 100] }).line).toBe('M0,100L100,0');
	});

	it('spaces values evenly when every x is the same', () => {
		expect(sparkGeometry([0, 10], { x: [3, 3] }).line).toBe('M0,100L100,0');
	});

	it('splits the newest stretch off as a tail that joins the line', () => {
		const g = sparkGeometry([0, 1, 2, 3, 4], { from: 3 });
		expect(g.line).toBe('M0,100L25,75L50,50');
		expect(g.tail).toBe('M50,50L75,25L100,0');
		// The wash and the end still cover the whole line.
		expect(g.end).toEqual([100, 0]);
		expect(g.area).toBe('M0,100L0,100L25,75L50,50L75,25L100,0L100,100Z');
	});

	it('draws no tail when from covers nothing or everything', () => {
		expect(sparkGeometry([0, 1, 2], { from: 0 }).tail).toBe('');
		expect(sparkGeometry([0, 1, 2], { from: 1 }).tail).toBe('');
		expect(sparkGeometry([0, 1, 2], { from: 3 }).tail).toBe('');
		expect(sparkGeometry([0, 1, 2], { from: 2 }).tail).toBe('M50,50L100,0');
	});

	it('keeps gaps inside a tail', () => {
		const g = sparkGeometry([0, 1, 2, null, 4], { from: 2 });
		expect(g.line).toBe('M0,100L25,75');
		expect(g.tail).toBe('M25,75L50,50M100,0h0.01');
	});
});
