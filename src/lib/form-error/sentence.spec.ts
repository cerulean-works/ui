import { describe, expect, it } from 'vitest';
import { sentence } from './sentence.js';

describe('sentence', () => {
	it('capitalises the first letter', () => {
		expect(sentence('quota exceeded for org cerulean')).toBe('Quota exceeded for org cerulean');
	});

	it('trims the edges and keeps the rest as sent', () => {
		expect(sentence('  run sweep-17 is RUNNING ')).toBe('Run sweep-17 is RUNNING');
	});

	it('leaves an empty or non-letter start alone', () => {
		expect(sentence('')).toBe('');
		expect(sentence('404: not found')).toBe('404: not found');
	});
});
