import { describe, expect, it } from 'vitest';
import { nextSort, sortRows } from './sort.js';

const by = <T>(rows: T[], desc = false) => sortRows(rows, (v) => v, desc);

describe('sortRows', () => {
	it('sorts numbers by size, both ways', () => {
		expect(by([10, 2, 33, -1, 0])).toEqual([-1, 0, 2, 10, 33]);
		expect(by([10, 2, 33, -1, 0], true)).toEqual([33, 10, 2, 0, -1]);
	});

	it('sorts strings naturally and without regard to case', () => {
		expect(by(['run-10', 'Run-9', 'run-1', 'run-2'])).toEqual([
			'run-1',
			'run-2',
			'Run-9',
			'run-10'
		]);
		expect(by(['beta', 'Alpha', 'gamma'], true)).toEqual(['gamma', 'beta', 'Alpha']);
	});

	it('sorts dates by time', () => {
		const [a, b, c] = ['2026-01-02', '2025-12-31', '2026-03-01'].map((d) => new Date(d));
		expect(by([a, b, c])).toEqual([b, a, c]);
		expect(by([a, b, c], true)).toEqual([c, a, b]);
	});

	it('puts missing values last in both directions', () => {
		const rows = [3, null, 1, undefined, Number.NaN, '', 2];
		expect(by(rows).slice(0, 3)).toEqual([1, 2, 3]);
		expect(by(rows, true).slice(0, 3)).toEqual([3, 2, 1]);
		expect(by(rows).slice(3)).toEqual([null, undefined, Number.NaN, '']);
		expect(by(rows, true).slice(3)).toEqual([null, undefined, Number.NaN, '']);
	});

	it('puts an invalid date with the missing values', () => {
		const ok = new Date('2026-01-01');
		const bad = new Date('not a date');
		expect(by([bad, ok], true)).toEqual([ok, bad]);
	});

	it('keeps equal values in their original order, both ways', () => {
		const rows = [
			{ id: 'a', gpus: 8 },
			{ id: 'b', gpus: 4 },
			{ id: 'c', gpus: 8 },
			{ id: 'd', gpus: 4 }
		];
		const ids = (desc: boolean) => sortRows(rows, (r) => r.gpus, desc).map((r) => r.id);
		expect(ids(false)).toEqual(['b', 'd', 'a', 'c']);
		expect(ids(true)).toEqual(['a', 'c', 'b', 'd']);
	});

	it('sorts booleans false first', () => {
		expect(by([true, false, true])).toEqual([false, true, true]);
	});

	it('leaves the input as it was', () => {
		const rows = [3, 1, 2];
		by(rows);
		expect(rows).toEqual([3, 1, 2]);
	});

	it('handles an empty list', () => {
		expect(by([])).toEqual([]);
	});
});

describe('nextSort', () => {
	it('starts a new column its first way', () => {
		expect(nextSort(null, 'name', false)).toEqual({ id: 'name', desc: false });
		expect(nextSort({ id: 'name', desc: false }, 'gpus', true)).toEqual({ id: 'gpus', desc: true });
	});

	it('flips, then clears', () => {
		expect(nextSort({ id: 'gpus', desc: true }, 'gpus', true)).toEqual({ id: 'gpus', desc: false });
		expect(nextSort({ id: 'gpus', desc: false }, 'gpus', true)).toBeNull();
		expect(nextSort({ id: 'name', desc: true }, 'name', false)).toBeNull();
	});
});
