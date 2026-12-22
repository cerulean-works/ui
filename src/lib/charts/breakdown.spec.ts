import { describe, expect, it } from 'vitest';
import { OTHER, partsSum, sharePercents, shownParts } from './breakdown.js';
import { SERIES_OTHER, seriesColors } from './series.js';

const part = (label: string, value: number) => ({ label, value });

describe('shownParts', () => {
	it('lists the parts largest first, each with its share of their sum', () => {
		const shown = shownParts(
			[part('egress', 10), part('gpu', 30), part('storage', 60)],
			seriesColors()
		);
		expect(shown.map((p) => [p.label, p.share])).toEqual([
			['storage', 0.6],
			['gpu', 0.3],
			['egress', 0.1]
		]);
	});

	it('folds all past the fourth into Other, in the grey, when there are more than five', () => {
		const parts = [1, 2, 3, 4, 5, 6].map((v) => part(`p${v}`, v));
		const shown = shownParts(parts, seriesColors());
		expect(shown.map((p) => p.label)).toEqual(['p6', 'p5', 'p4', 'p3', OTHER]);
		expect(shown[4]).toMatchObject({ value: 3, color: SERIES_OTHER, other: true });
	});

	it('keeps exactly five parts as five rows', () => {
		const shown = shownParts(
			[1, 2, 3, 4, 5].map((v) => part(`p${v}`, v)),
			seriesColors()
		);
		expect(shown).toHaveLength(5);
		expect(shown.some((p) => p.other)).toBe(false);
	});

	it('takes shares of a given total, past the parts', () => {
		const shown = shownParts([part('a', 25)], seriesColors(), { total: 100 });
		expect(shown[0].share).toBe(0.25);
	});

	it('leaves out empty, negative and unreadable parts, and shares nothing of nothing', () => {
		const shown = shownParts([part('a', 0), part('b', -3), part('c', NaN)], seriesColors());
		expect(shown).toEqual([]);
		expect(shownParts([part('a', 2)], seriesColors(), { total: 0 })[0].share).toBe(0);
	});

	it("keeps a part's colour by its label, and a colour it was given", () => {
		const colors = seriesColors();
		colors.of('gpu');
		const shown = shownParts(
			[part('storage', 9), part('gpu', 1), { ...part('x', 5), color: 'red' }],
			colors
		);
		expect(shown.find((p) => p.label === 'gpu')?.color).toBe('var(--series-1)');
		expect(shown.find((p) => p.label === 'storage')?.color).toBe('var(--series-2)');
		expect(shown.find((p) => p.label === 'x')?.color).toBe('red');
	});

	it('keeps a part the source marked other last and grey, joined to the fold', () => {
		const shown = shownParts(
			[
				{ label: 'Rest', value: 90, other: true },
				{ label: 'a', value: 10 },
				{ label: 'b', value: 5 }
			],
			seriesColors()
		);
		expect(shown.map((p) => [p.label, p.value, p.other ?? false])).toEqual([
			['a', 10, false],
			['b', 5, false],
			['Other', 90, true]
		]);
	});
});

describe('partsSum', () => {
	it('adds the parts that count, leaving out zero, negative and missing values', () => {
		expect(partsSum([part('gpu', 30), part('storage', 12.5)])).toBe(42.5);
		expect(partsSum([part('gpu', 30), part('refund', -5), part('none', 0)])).toBe(30);
		expect(partsSum([part('gpu', NaN), part('cpu', Infinity), part('egress', 2)])).toBe(2);
	});

	it('is 0 of nothing', () => {
		expect(partsSum([])).toBe(0);
	});
});

describe('sharePercents', () => {
	it('adds up to 100% for the parts of a whole, never 101%', () => {
		// 52.5 + 23.75 + 2.6 + 21.15: each rounded alone reads 53 + 24 + 3 + 21 = 101.
		expect(sharePercents([0.525, 0.2375, 0.026, 0.2115])).toEqual(['52%', '24%', '3%', '21%']);
	});

	it('keeps a part short of the whole short of it', () => {
		expect(sharePercents([0.3, 0.2])).toEqual(['30%', '20%']);
	});

	it('marks slivers and nearly all', () => {
		expect(sharePercents([0.996, 0.004])).toEqual(['>99%', '<1%']);
		expect(sharePercents([1])).toEqual(['100%']);
		expect(sharePercents([0, NaN])).toEqual(['0%', '0%']);
	});
});
