import { describe, expect, it } from 'vitest';
import { enterDefault, near, parseSearch, searchScore, spelledIn } from './search.js';

describe('parseSearch', () => {
	it('splits words and quoted phrases', () => {
		expect(parseSearch(' Eval "Bank V1"  x ')).toEqual({
			phrases: ['bank v1'],
			words: ['eval', 'x']
		});
		expect(parseSearch('a "open phrase')).toEqual({ phrases: ['open phrase'], words: ['a'] });
	});
});

describe('near', () => {
	it('counts edits, a swap as one', () => {
		expect(near('bnak', 'bank', 1)).toBe(true);
		expect(near('bak', 'bank', 1)).toBe(true);
		expect(near('bxyk', 'bank', 1)).toBe(false);
	});
});

describe('searchScore', () => {
	const s = (q: string, label: string, kw: string[] = []) => searchScore(q, label, kw);

	it('finds words in any order, lower than in order', () => {
		expect(s('bank eval', 'bank-eval')).toBeGreaterThan(0);
		expect(s('eval bank', 'bank-eval')).toBeGreaterThan(0);
		expect(s('eval bank', 'bank-eval')).toBeLessThan(s('bank eval', 'bank-eval'));
	});

	it('ignores separators inside a word', () => {
		expect(s('bankeval', 'bank-eval')).toBeGreaterThan(0);
		expect(s('webshare', 'web_share 0.6')).toBeGreaterThan(0);
	});

	it('forgives a typo, ranked last', () => {
		expect(s('bnak', 'bank-eval')).toBeGreaterThan(0);
		expect(s('bnak', 'bank-eval')).toBeLessThan(s('eval bank', 'bank-eval'));
		expect(s('bnk', 'zzz')).toBe(0);
		expect(s('xyz', 'bank-eval')).toBe(0);
	});

	it('keeps a quoted phrase whole', () => {
		expect(s('"bank eval"', 'bank eval v1')).toBeGreaterThan(0);
		expect(s('"eval bank"', 'bank eval v1')).toBe(0);
		expect(s('"cerulean bank"', 'cerulean-bank')).toBeGreaterThan(0);
	});

	it('matches keywords too', () => {
		expect(s('pretrain bank', 'bank-eval', ['pretrain/bank-eval'])).toBeGreaterThan(0);
	});
});

describe('edge cases', () => {
	it('lets everything through an empty search', () => {
		expect(searchScore('', 'anything')).toBe(1);
		expect(searchScore('   ', 'anything')).toBe(1);
		expect(searchScore('""', 'anything')).toBe(1);
	});

	it('forgives no typo in a short word, two in a long one', () => {
		expect(searchScore('bnx', 'bank')).toBe(0);
		expect(searchScore('bxnk', 'bank')).toBeGreaterThan(0);
		expect(searchScore('chekcpiont', 'checkpoint')).toBeGreaterThan(0);
		expect(near('abc', 'abcdef', 2)).toBe(false);
	});
});

describe('spelledIn', () => {
	it('finds each word inside the name or a keyword, separators ignored', () => {
		expect(spelledIn('base', 'baseline')).toBe(true);
		expect(spelledIn('bankeval', 'bank-eval')).toBe(true);
		expect(spelledIn('eval bank', 'bank-eval')).toBe(true);
		expect(spelledIn('128k', 'long-context', ['128k'])).toBe(true);
		expect(spelledIn('"bank eval"', 'bank-eval')).toBe(true);
		expect(spelledIn('', 'anything')).toBe(true);
	});

	it('refuses a typo, or letters scattered through the name', () => {
		expect(spelledIn('bnak', 'bank')).toBe(false);
		expect(spelledIn('gpu2', 'gpu-node-2')).toBe(false);
		expect(spelledIn('baseline-v2', 'baseline')).toBe(false);
	});
});

describe('enterDefault', () => {
	const row = (label: string, more: { disabled?: boolean; create?: boolean } = {}) => ({
		label,
		...more
	});
	const create = row('Create', { create: true });

	it('takes the best match spelled out in what is typed, before Create', () => {
		const bank = row('bank');
		expect(enterDefault('ban', [bank, create])).toBe(bank);
		expect(enterDefault('ban', [bank])).toBe(bank);
	});

	it('leaves a typo or a scattered match to Create, when Create is offered', () => {
		const bank = row('bank');
		expect(enterDefault('bnak', [bank, create])).toBe(create);
		expect(enterDefault('bnak', [bank])).toBe(bank);
		expect(enterDefault('gpu2', [row('gpu-node-2'), create])).toBe(create);
		// A server's answer for exactly what's typed is sure, though its label doesn't spell it.
		const found = { ...row('imagenet-1k'), answered: true };
		expect(enterDefault('ds-1234', [found, create])).toBe(found);
	});

	it('skips rows that cannot be chosen', () => {
		const second = row('bank-2');
		expect(enterDefault('bank', [row('bank', { disabled: true }), second, create])).toBe(second);
		expect(enterDefault('bank', [row('bank', { disabled: true }), create])).toBe(create);
		expect(enterDefault('bank', [row('bank', { disabled: true })])).toBeNull();
		expect(enterDefault('', [])).toBeNull();
	});
});
