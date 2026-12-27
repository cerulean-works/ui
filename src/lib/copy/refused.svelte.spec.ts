import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { Toaster, toast } from '../toast/index.js';
import { setWords, WORDS } from '../words/index.js';
import CopyBlock from './CopyBlock.svelte';
import CopyButton from './CopyButton.svelte';

const SECRET = 'made_up_5f0c9e7a';

/** The whole document but the block that chose to show the text. */
function outsideBlock() {
	const root = document.documentElement.cloneNode(true) as HTMLElement;
	root.querySelectorAll('[data-slot="copy-block"] pre').forEach((block) => block.remove());
	return root.outerHTML;
}

const toasted = (text: string) => expect.element(page.getByText(text, { exact: true }));
const selected = () => getSelection()?.toString();

const REFUSALS = {
	'the clipboard refuses': () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
	},
	'there is no clipboard': () => {
		Object.defineProperty(navigator, 'clipboard', { value: undefined, configurable: true });
	}
};

describe.each(Object.entries(REFUSALS))('when %s', (_, refuse) => {
	beforeEach(() => {
		getSelection()?.removeAllRanges();
		refuse();
		render(Toaster);
	});

	afterEach(async () => {
		toast.dismiss();
		await expect.poll(() => document.querySelector('[data-sonner-toast]')).toBeNull();
		setWords(() => WORDS);
		vi.restoreAllMocks();
		// The mock sits on the navigator itself; without it the browser's own shows again.
		Reflect.deleteProperty(navigator, 'clipboard');
	});

	it.each([false, true])('a block selects its text and keeps it there (wrap: %s)', async (wrap) => {
		render(CopyBlock, { text: SECRET, label: 'Copy token', wrap });
		await page.getByRole('button', { name: 'Copy token' }).click();
		await toasted(WORDS.copySelected).toBeVisible();
		expect(selected()).toBe(SECRET);
		expect(outsideBlock()).not.toContain(SECRET);
	});

	it('a button alone says so without the text', async () => {
		const oncopied = vi.fn();
		render(CopyButton, { text: SECRET, label: 'Copy token', oncopied });
		await page.getByRole('button', { name: 'Copy token' }).click();
		await toasted(WORDS.copyFailed('')).toBeVisible();
		expect(selected()).toBe('');
		expect(oncopied).not.toHaveBeenCalled();
		expect(outsideBlock()).not.toContain(SECRET);
	});

	it('an app’s older words, which put the text in, get none', async () => {
		setWords(() => ({ ...WORDS, copyFailed: (text: string) => `無法複製，請手動選取：${text}` }));
		render(CopyButton, { text: SECRET, label: 'Copy token' });
		await page.getByRole('button', { name: 'Copy token' }).click();
		await toasted('無法複製，請手動選取：').toBeVisible();
		expect(outsideBlock()).not.toContain(SECRET);
	});
});

it('a block that copies selects nothing and says nothing', async () => {
	getSelection()?.removeAllRanges();
	const write = vi.spyOn(navigator.clipboard, 'writeText').mockResolvedValue();
	render(Toaster);
	render(CopyBlock, { text: SECRET, label: 'Copy token' });
	await page.getByRole('button', { name: 'Copy token' }).click();
	await expect.element(page.getByRole('button', { name: 'Copied' })).toBeVisible();
	expect(write).toHaveBeenCalledExactlyOnceWith(SECRET);
	expect(selected()).toBe('');
	expect(document.querySelector('[data-sonner-toast]')).toBeNull();
	vi.restoreAllMocks();
});
