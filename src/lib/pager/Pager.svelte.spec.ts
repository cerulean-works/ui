import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it, vi } from 'vitest';
import '../../routes/layout.css';
import Pager from './Pager.svelte';

const nav = () => page.getByRole('navigation', { name: 'Runs pages' });

describe('Pager', () => {
	it('says the range and turns pages by link, the last arrow off', async () => {
		render(Pager, { page: 3, size: 50, total: 120, label: 'Runs', href: (p) => `?page=${p}` });
		await expect.element(nav()).toHaveTextContent(/101–120\s*of 120/);
		const back = page.getByRole('link', { name: 'Previous page' });
		await expect.element(back).toHaveAttribute('href', '?page=2');
		await expect.element(page.getByRole('button', { name: 'Next page' })).toBeDisabled();
	});

	it('keeps one width as the pages turn', async () => {
		const { rerender } = render(Pager, {
			page: 1,
			size: 5,
			total: 1200,
			label: 'Runs',
			onpage: vi.fn()
		});
		const width = () => nav().element().getBoundingClientRect().width;
		const before = width();
		await rerender({ page: 240 });
		await expect.element(nav()).toHaveTextContent('1,196–1,200');
		expect(width()).toBe(before);
	});

	it('turns pages by callback and offers page sizes', async () => {
		const onpage = vi.fn();
		const onsize = vi.fn();
		render(Pager, {
			page: 1,
			size: 50,
			total: 120,
			label: 'Runs',
			onpage,
			sizes: [25, 50, 100],
			onsize
		});
		await page.getByRole('button', { name: 'Next page' }).click();
		expect(onpage).toHaveBeenCalledWith(2);
		await page.getByRole('button', { name: /50 per page/ }).click();
		await page.getByRole('menuitemradio', { name: '100' }).click();
		expect(onsize).toHaveBeenCalledWith(100);
	});

	it('shows no arrows for one page', async () => {
		render(Pager, { page: 1, size: 50, total: 12, label: 'Runs', onpage: vi.fn() });
		await expect.element(nav()).toHaveTextContent(/1–12\s*of 12/);
		expect(page.getByRole('button', { name: 'Next page' }).query()).toBeNull();
	});
});
