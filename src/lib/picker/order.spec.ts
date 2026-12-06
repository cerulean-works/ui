import { computeCommandScore } from 'bits-ui';
import { describe, expect, it } from 'vitest';
import { filterItems, offersCreate, pinnedFirst, type PickerFilter } from './order.js';

const items = [
	{ value: 'a', label: 'Andrew Kuo', keywords: ['burnedinthesky'] },
	{ value: 'h', label: 'Harry Chang' },
	{ value: 'w', label: 'Wayne Lee', keywords: ['kdotwei'] },
	{ value: 'k', label: 'Kai Lin' }
];
const values = (list: { value: string }[]) => list.map((item) => item.value);
const score: PickerFilter = (search, label, keywords) =>
	computeCommandScore(label, search, keywords);

describe('pinnedFirst', () => {
	it('puts the pinned items first, both parts in the caller’s order', () => {
		expect(values(pinnedFirst(items, new Set(['w', 'a'])))).toEqual(['a', 'w', 'h', 'k']);
	});

	it('keeps the order with nothing pinned', () => {
		expect(values(pinnedFirst(items, new Set()))).toEqual(['a', 'h', 'w', 'k']);
	});

	it('ignores pinned values no item has', () => {
		expect(values(pinnedFirst(items, new Set(['gone', 'k'])))).toEqual(['k', 'a', 'h', 'w']);
	});
});

describe('filterItems', () => {
	it('keeps every item for an empty or blank search', () => {
		expect(values(filterItems(items, '  ', score))).toEqual(['a', 'h', 'w', 'k']);
	});

	it('drops the items scoring 0 and sorts the rest best first', () => {
		const byLength: PickerFilter = (search, label) =>
			label.toLowerCase().includes(search) ? 1 / label.length : 0;
		expect(values(filterItems(items, 'e', byLength))).toEqual(['w', 'a']);
	});

	it('keeps the caller’s order between equal scores', () => {
		const flat: PickerFilter = (search, label) => (label.toLowerCase().includes(search) ? 1 : 0);
		expect(values(filterItems(items, 'a', flat))).toEqual(['a', 'h', 'w', 'k']);
	});

	it('matches keywords through the filter', () => {
		expect(values(filterItems(items, 'kdot', score))).toEqual(['w']);
	});

	it('trims the search before scoring', () => {
		const seen: string[] = [];
		filterItems(items, ' har ', (search) => (seen.push(search), 0));
		expect(new Set(seen)).toEqual(new Set(['har']));
	});
});

describe('offersCreate', () => {
	it('offers for text no label matches exactly', () => {
		expect(offersCreate(items, 'Harry')).toBe(true);
	});

	it('does not offer for an exact label, case and spaces aside', () => {
		expect(offersCreate(items, '  harry chang ')).toBe(false);
	});

	it('does not offer for an empty search', () => {
		expect(offersCreate(items, '   ')).toBe(false);
	});
});
