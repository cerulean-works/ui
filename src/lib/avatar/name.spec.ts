import { describe, expect, it } from 'vitest';
import { initials, nameColor } from './name.js';

describe('nameColor', () => {
	it('is stable for a name', () => {
		expect(nameColor('Andrew Kuo')).toBe(nameColor('Andrew Kuo'));
	});

	it('ignores case and outer spaces', () => {
		expect(nameColor('  wayne lee ')).toBe(nameColor('Wayne Lee'));
	});

	it('is a series token white text reads on', () => {
		expect(nameColor('Harry Chang')).toMatch(/^var\(--series-(1|2|6|7|8|9|10|11)\)$/);
		expect(nameColor('')).toMatch(/^var\(--series-\d+\)$/);
	});

	it('spreads names over several colours', () => {
		const names = ['ada', 'grace', 'linus', 'barbara', 'ken', 'dennis', 'margaret', 'alan'];
		expect(new Set(names.map(nameColor)).size).toBeGreaterThan(3);
	});
});

describe('initials', () => {
	it('takes the first and last names’ first letters', () => {
		expect(initials('Andrew Kuo')).toBe('AK');
		expect(initials('Ada King Lovelace')).toBe('AL');
	});

	it('takes one letter from a single word or handle', () => {
		expect(initials('harrychangtw')).toBe('H');
	});

	it('splits handles and addresses on dots, dashes and underscores', () => {
		expect(initials('wayne.lee')).toBe('WL');
		expect(initials('kdot_wei')).toBe('KW');
	});

	it('keeps a non-Latin letter whole', () => {
		expect(initials('張 其威')).toBe('張其');
	});

	it('is a question mark for an empty name', () => {
		expect(initials('   ')).toBe('?');
	});
});
