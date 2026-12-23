import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CopyButton from '../copy/CopyButton.svelte';
import { LIST_SHORTCUTS } from '../keys/index.js';
import Pager from '../pager/Pager.svelte';
import { setWords, WORDS } from './index.js';

describe('words', () => {
	afterEach(() => setWords(() => WORDS));

	it('says English until an app sets its language', async () => {
		const screen = render(CopyButton, { text: 'x' });
		await expect.element(screen.getByRole('button', { name: 'Copy' })).toBeVisible();
		expect(LIST_SHORTCUTS[0]).toMatchObject({ label: 'Search the list', group: 'Lists' });
	});

	it('says an app’s words where they are drawn, in the order of its language', async () => {
		const zh = {
			...WORDS,
			copy: '複製',
			listSearch: '搜尋清單',
			ofRows: (n: string) => `共 ${n} 筆`
		};
		setWords(() => zh);
		const copy = render(CopyButton, { text: 'x' });
		await expect.element(copy.getByRole('button', { name: '複製' })).toBeVisible();
		const pager = render(Pager, { page: 1, size: 10, total: 1200, label: 'Runs' });
		await expect.element(pager.getByText('共 1,200 筆')).toBeVisible();
		expect(LIST_SHORTCUTS[0].label).toBe('搜尋清單');
	});
});
