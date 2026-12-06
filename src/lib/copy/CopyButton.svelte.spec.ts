import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import CopyButton from './CopyButton.svelte';

describe('CopyButton', () => {
	let written: string[];

	beforeEach(() => {
		written = [];
		vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (text) => {
			written.push(text);
		});
	});

	afterEach(() => vi.restoreAllMocks());

	it('writes its text to the clipboard and confirms with a check', async () => {
		let copied = 0;
		render(CopyButton, { text: 'run_01HZX3', label: 'Copy run ID', oncopied: () => copied++ });
		await page.getByRole('button', { name: 'Copy run ID' }).click();
		expect(written).toEqual(['run_01HZX3']);
		expect(copied).toBe(1);
		const done = page.getByRole('button', { name: 'Copied' });
		await expect.element(done).toBeVisible();
		expect(done.element().querySelector('[data-icon="check"]')).not.toBeNull();
	});

	it('goes back to the copy icon after a moment', async () => {
		vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
		render(CopyButton, { text: 'abc' });
		await page.getByRole('button', { name: 'Copy' }).click();
		await expect.element(page.getByRole('button', { name: 'Copied' })).toBeVisible();
		vi.advanceTimersByTime(1600);
		vi.useRealTimers();
		await expect.element(page.getByRole('button', { name: 'Copy' })).toBeVisible();
	});

	it('stays a copy button when the clipboard refuses', async () => {
		vi.spyOn(navigator.clipboard, 'writeText').mockRejectedValue(new Error('denied'));
		render(CopyButton, { text: 'abc' });
		await page.getByRole('button', { name: 'Copy' }).click();
		await expect.element(page.getByRole('button', { name: 'Copy' })).toBeVisible();
		expect(page.getByRole('button', { name: 'Copied' }).elements()).toHaveLength(0);
	});
});
