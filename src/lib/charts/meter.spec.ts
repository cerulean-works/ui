import { describe, expect, it } from 'vitest';
import { amount, percent, share } from './meter.js';

describe('share', () => {
	it('is the fraction of the whole', () => {
		expect(share(64, 256)).toBe(0.25);
	});

	it('holds between 0 and 1', () => {
		expect(share(300, 256)).toBe(1);
		expect(share(-4, 256)).toBe(0);
	});

	it('is 0 of an empty, negative or missing whole, and of a value that is not a number', () => {
		expect(share(3, 0)).toBe(0);
		expect(share(3, -1)).toBe(0);
		expect(share(3, NaN)).toBe(0);
		expect(share(NaN, 10)).toBe(0);
	});
});

describe('percent', () => {
	it('rounds to a whole percentage', () => {
		expect(percent(0.832)).toBe('83%');
		expect(percent(0)).toBe('0%');
		expect(percent(1)).toBe('100%');
	});

	it('never rounds a sliver to 0% or nearly all to 100%', () => {
		expect(percent(0.001)).toBe('<1%');
		expect(percent(0.996)).toBe('>99%');
	});
});

describe('amount', () => {
	it('keeps four figures at most', () => {
		expect(amount(213)).toBe('213');
		expect(amount(88.25)).toBe('88.25');
		expect(amount(0.123456)).toBe('0.1235');
		expect(amount(9999)).toBe('9,999');
	});

	it('goes compact from 10,000', () => {
		expect(amount(12_345)).toBe('12.3K');
		expect(amount(2_500_000)).toBe('2.5M');
		expect(amount(-12_345)).toBe('-12.3K');
	});
});
