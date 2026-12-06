import { describe, expect, it } from 'vitest';
import { LruCache } from './lru.js';

describe('LruCache', () => {
	it('keeps at most max entries, letting the oldest go', () => {
		const cache = new LruCache<string, number>(2);
		cache.set('a', 1).set('b', 2).set('c', 3);
		expect(cache.size).toBe(2);
		expect(cache.has('a')).toBe(false);
		expect([...cache.keys()]).toEqual(['b', 'c']);
	});

	it('makes an entry read the freshest', () => {
		const cache = new LruCache<string, number>(2);
		cache.set('a', 1).set('b', 2);
		expect(cache.get('a')).toBe(1);
		cache.set('c', 3);
		expect([...cache.keys()]).toEqual(['a', 'c']);
	});

	it('makes an entry written again the freshest, with its new value', () => {
		const cache = new LruCache<string, number>(3);
		cache.set('a', 1).set('b', 2).set('a', 10);
		expect([...cache.keys()]).toEqual(['b', 'a']);
		expect(cache.get('a')).toBe(10);
	});

	it('answers a miss without changing the order', () => {
		const cache = new LruCache<string, number>(2);
		cache.set('a', 1).set('b', 2);
		expect(cache.get('z')).toBeUndefined();
		expect([...cache.keys()]).toEqual(['a', 'b']);
	});

	it('keeps a falsy value', () => {
		const cache = new LruCache<string, number | null>(2);
		cache.set('zero', 0).set('none', null);
		expect(cache.get('zero')).toBe(0);
		expect(cache.has('none')).toBe(true);
		expect(cache.get('none')).toBeNull();
	});

	it('deletes and clears', () => {
		const cache = new LruCache<string, number>(2);
		cache.set('a', 1).set('b', 2);
		expect(cache.delete('a')).toBe(true);
		expect(cache.delete('a')).toBe(false);
		cache.clear();
		expect(cache.size).toBe(0);
	});

	it('refuses a size under one', () => {
		expect(() => new LruCache(0)).toThrow(RangeError);
		expect(() => new LruCache(Number.NaN)).toThrow(RangeError);
	});
});
