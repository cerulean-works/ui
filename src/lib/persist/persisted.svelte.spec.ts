import { afterEach, describe, expect, it } from 'vitest';
import { PERSIST_DEBOUNCE, persisted } from './persisted.svelte.js';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

afterEach(() => localStorage.clear());

describe('persisted', () => {
	it('starts at the initial value, and at the kept one on the next visit', async () => {
		const first = persisted('t:sort', { id: 'name', desc: false });
		expect(first.current).toEqual({ id: 'name', desc: false });
		first.current = { id: 'cost', desc: true };
		await sleep(PERSIST_DEBOUNCE + 50);
		expect(persisted('t:sort', null).current).toEqual({ id: 'cost', desc: true });
	});

	it('makes one write for a run of changes, after the debounce', async () => {
		const width = persisted('t:width', 200);
		for (let w = 201; w <= 240; w++) width.current = w;
		expect(localStorage.getItem('t:width')).toBeNull();
		await sleep(PERSIST_DEBOUNCE + 50);
		expect(localStorage.getItem('t:width')).toBe('240');
	});

	it('writes a waiting change when the page is hidden', () => {
		const tab = persisted('t:tab', 'runs');
		tab.current = 'evals';
		window.dispatchEvent(new Event('pagehide'));
		expect(localStorage.getItem('t:tab')).toBe('"evals"');
	});

	it('falls back to the initial value for an unreadable or invalid kept value', () => {
		localStorage.setItem('t:bad', '{not json');
		expect(persisted('t:bad', 1).current).toBe(1);
		localStorage.setItem('t:old', '"wide"');
		expect(
			persisted('t:old', 244, { read: (v) => (typeof v === 'number' ? v : undefined) }).current
		).toBe(244);
	});

	it("follows another tab's write while it is read in an effect", async () => {
		const hidden = persisted('t:hidden', [] as string[]);
		let seen: string[] = [];
		const stop = $effect.root(() => {
			$effect(() => {
				seen = hidden.current;
			});
		});
		await sleep(0);
		window.dispatchEvent(
			new StorageEvent('storage', {
				key: 't:hidden',
				newValue: '["cost"]',
				storageArea: localStorage
			})
		);
		await sleep(0);
		expect(seen).toEqual(['cost']);
		stop();
	});

	it('resets to the initial value, dropping a waiting write', async () => {
		const sort = persisted('t:reset', 'a');
		sort.current = 'b';
		sort.reset();
		expect(sort.current).toBe('a');
		await sleep(PERSIST_DEBOUNCE + 50);
		expect(localStorage.getItem('t:reset')).toBeNull();
	});

	it('gives back a kept null, not the default', () => {
		localStorage.setItem('test:null', 'null');
		const sort = persisted<{ id: string } | null>('test:null', { id: 'name' });
		expect(sort.current).toBeNull();
		localStorage.removeItem('test:null');
	});
});
