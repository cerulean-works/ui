import { describe, expect, it } from 'vitest';
import { share } from './meter.js';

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
