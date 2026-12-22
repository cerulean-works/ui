import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import ViewBarFixture from './ViewBarFixture.spec.svelte';
import '../../routes/layout.css';

const filter = (id: string, field: string, value: string, onremove = vi.fn()) => ({
	id,
	field,
	value,
	onremove
});

beforeEach(async () => {
	await page.viewport(1280, 800);
});
afterEach(() => (document.body.innerHTML = ''));

const bar = () => document.querySelector<HTMLElement>('[data-slot="view-bar"]')!;

describe('ViewBar', () => {
	it('is one 44px row, its views links with the chosen one current', async () => {
		render(ViewBarFixture, { filters: [], onfilter: vi.fn() });
		expect(bar().getBoundingClientRect().height).toBe(44);
		const tabs = [...bar().querySelectorAll('nav a')];
		expect(tabs.map((a) => a.getAttribute('href'))).toEqual(['/runs', '/runs?view=active']);
		expect(tabs.map((a) => a.getAttribute('aria-current'))).toEqual([null, 'page']);
		await expect.element(page.getByRole('status')).toHaveTextContent('128 runs');
	});

	it('says Filter alone, and turns to an icon after the chips', async () => {
		const onfilter = vi.fn();
		const { rerender } = render(ViewBarFixture, { filters: [], onfilter });
		await page.getByRole('button', { name: 'Filter', exact: true }).click();
		expect(onfilter).toHaveBeenCalledOnce();
		expect(
			page.getByRole('button', { name: 'Filter', exact: true }).element().textContent?.trim()
		).toBe('Filter');
		await rerender({ filters: [filter('state', 'State', 'Running')], onfilter });
		expect(
			page.getByRole('button', { name: 'Filter', exact: true }).element().textContent?.trim()
		).toBe('');
	});

	it('draws each filter as field, op and value, removed by its ×', async () => {
		const remove = vi.fn();
		render(ViewBarFixture, { filters: [filter('state', 'State', 'Running', remove)] });
		const chip = bar().querySelector('li')!;
		expect([...chip.children].map((c) => c.textContent?.trim())).toEqual([
			'State',
			'is',
			'Running',
			''
		]);
		await page.getByRole('button', { name: 'Remove the State filter' }).click();
		expect(remove).toHaveBeenCalledOnce();
	});

	it('offers Clear filters once two are in use', async () => {
		const onclear = vi.fn();
		const one = [filter('state', 'State', 'Running')];
		const { rerender } = render(ViewBarFixture, { filters: one, onclear });
		expect(page.getByRole('button', { name: 'Clear filters' }).query()).toBeNull();
		await rerender({ filters: [...one, filter('owner', 'Owner', 'bert')], onclear });
		await page.getByRole('button', { name: 'Clear filters' }).click();
		expect(onclear).toHaveBeenCalledOnce();
	});

	it('searches as typed and opens Display in one frame', async () => {
		render(ViewBarFixture, { filters: [] });
		await userEvent.type(page.getByRole('searchbox', { name: 'Search' }), 'sweep');
		await expect.element(page.getByTestId('search')).toHaveTextContent('sweep');
		await page.getByRole('button', { name: 'Display' }).click();
		await expect.element(page.getByTestId('display')).toBeVisible();
	});

	it('keeps a chip whole on a phone: the count goes and the search folds to its icon', async () => {
		await page.viewport(390, 844);
		const remove = vi.fn();
		render(ViewBarFixture, {
			filters: [filter('role', 'Role', 'Owner', remove)],
			onfilter: vi.fn()
		});
		const x = page.getByRole('button', { name: 'Remove the Role filter' });
		await expect.element(x).toBeVisible();
		const box = x.element().getBoundingClientRect();
		expect(box.right).toBeLessThanOrEqual(390);
		await x.click();
		expect(remove).toHaveBeenCalledOnce();
		await page.getByRole('button', { name: 'Display' }).click();
		await expect.element(page.getByTestId('display')).toBeVisible();
		expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(390);
	});

	it('keeps focus on Filter when the first filter lands and the button is redrawn', async () => {
		const { rerender } = render(ViewBarFixture, { filters: [], onfilter: vi.fn() });
		(page.getByRole('button', { name: 'Filter' }).element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		await rerender({ filters: [filter('owner', 'Owner', 'bert')], onfilter: vi.fn() });
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Filter');
	});

	it('brings focus back to Filter when the palette it opened closes after the chip lands', async () => {
		const field = document.createElement('input');
		const onfilter = () => {
			document.body.append(field);
			field.focus();
		};
		const { rerender } = render(ViewBarFixture, { filters: [], onfilter });
		(page.getByRole('button', { name: 'Filter' }).element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		expect(document.activeElement).toBe(field);
		await rerender({ filters: [filter('owner', 'Owner', 'bert')], onfilter });
		// The palette closes: its field goes, focus with it.
		field.remove();
		await expect.poll(() => document.activeElement?.getAttribute('aria-label')).toBe('Filter');
	});

	it('keeps focus in the bar when a filter goes from the keyboard', async () => {
		const { rerender } = render(ViewBarFixture, {
			filters: [filter('state', 'State', 'Running'), filter('owner', 'Owner', 'bert')],
			onfilter: vi.fn()
		});
		const remove = page.getByRole('button', { name: 'Remove the State filter' });
		(remove.element() as HTMLElement).focus();
		await userEvent.keyboard('{Enter}');
		// The app's filters update a moment later, as a URL change would.
		await rerender({ filters: [filter('owner', 'Owner', 'bert')], onfilter: vi.fn() });
		await expect
			.poll(() => document.activeElement?.getAttribute('aria-label'))
			.toBe('Remove the Owner filter');
		await userEvent.keyboard('{Enter}');
		await rerender({ filters: [], onfilter: vi.fn() });
		await expect.poll(() => document.activeElement?.textContent?.trim()).toBe('Filter');
	});
});
