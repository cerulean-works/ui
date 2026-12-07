import { describe, expect, it } from 'vitest';
import { SERIES_OTHER, seriesColors } from './series.js';

describe('seriesColors', () => {
	it('gives each new key the next slot', () => {
		const colors = seriesColors();
		expect(colors.of('ann')).toBe('var(--series-1)');
		expect(colors.of('bo')).toBe('var(--series-2)');
		expect(colors.of('cy')).toBe('var(--series-3)');
	});

	it('keeps a key in its slot whatever order it is asked in later', () => {
		const colors = seriesColors();
		colors.of('ann');
		colors.of('bo');
		expect(colors.of('bo')).toBe('var(--series-2)');
		expect(colors.of('ann')).toBe('var(--series-1)');
	});

	it('greys keys past the twelfth slot rather than repeat a colour', () => {
		const colors = seriesColors();
		for (let i = 0; i < 12; i++) colors.of(`k${i}`);
		expect(colors.of('k12')).toBe(SERIES_OTHER);
		expect(colors.of('k0')).toBe('var(--series-1)');
	});

	it('keeps each chart its own slots', () => {
		const a = seriesColors();
		const b = seriesColors();
		a.of('ann');
		expect(b.of('bo')).toBe('var(--series-1)');
	});

	it('greys keys outside the top without spending a slot on them', () => {
		const colors = seriesColors();
		const top = ['ann', 'cy'];
		expect(colors.of('ann', top)).toBe('var(--series-1)');
		expect(colors.of('bo', top)).toBe(SERIES_OTHER);
		expect(colors.of('cy', top)).toBe('var(--series-2)');
	});

	it('keeps a key that leaves and rejoins the top in its slot', () => {
		const colors = seriesColors();
		colors.of('ann', ['ann', 'bo']);
		colors.of('bo', ['ann', 'bo']);
		expect(colors.of('ann', ['bo'])).toBe(SERIES_OTHER);
		expect(colors.of('ann', ['ann'])).toBe('var(--series-1)');
	});

	it('greys every key when the top is empty', () => {
		expect(seriesColors().of('ann', [])).toBe(SERIES_OTHER);
	});
});
