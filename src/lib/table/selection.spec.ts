import { describe, expect, it } from 'vitest';
import { clickSelect, toggleAll } from './selection.js';

const keys = ['a', 'b', 'c', 'd', 'e'];
const sorted = (list: string[]) => [...list].sort();

describe('clickSelect', () => {
	it('toggles one row on a plain click', () => {
		expect(clickSelect([], keys, 'c', null, false)).toEqual(['c']);
		expect(clickSelect(['c'], keys, 'c', 'c', false)).toEqual([]);
	});

	it('selects the range from the anchor on a shift-click, either way', () => {
		expect(sorted(clickSelect(['b'], keys, 'd', 'b', true))).toEqual(['b', 'c', 'd']);
		expect(sorted(clickSelect(['d'], keys, 'b', 'd', true))).toEqual(['b', 'c', 'd']);
	});

	it('clears the range when the clicked row was on', () => {
		expect(clickSelect(keys, keys, 'd', 'b', true)).toEqual(['a', 'e']);
	});

	it('takes the range from the top when nothing was clicked yet', () => {
		expect(sorted(clickSelect([], keys, 'c', null, true))).toEqual(['a', 'b', 'c']);
	});

	it('falls back to one row when the anchor is no longer listed', () => {
		expect(clickSelect([], keys, 'c', 'gone', true)).toEqual(['c']);
	});

	it('keeps selected rows that are not listed', () => {
		expect(sorted(clickSelect(['z'], keys, 'a', null, false))).toEqual(['a', 'z']);
	});
});

describe('toggleAll', () => {
	it('selects every listed row when some or none are', () => {
		expect(sorted(toggleAll([], keys))).toEqual(keys);
		expect(sorted(toggleAll(['b'], keys))).toEqual(keys);
	});

	it('clears the listed rows once all are selected, keeping the others', () => {
		expect(toggleAll([...keys, 'z'], keys)).toEqual(['z']);
	});

	it('does nothing with no rows', () => {
		expect(toggleAll(['z'], [])).toEqual(['z']);
	});
});
