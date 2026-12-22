import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Fixture from './DataTableParity.spec.svelte';
import '../../routes/layout.css';

const HOSTS = [
	{ id: 'a', name: 'static.crates.io', site: 'github-rust', passes: 12 },
	{ id: 'b', name: 'index.crates.io', site: 'github-rust', passes: 3 }
];

const rows = () => [...document.querySelectorAll<HTMLElement>('[role="rowgroup"] > [role="row"]')];
const headers = () =>
	[...document.querySelectorAll('[role="columnheader"]')].map((h) => h.textContent?.trim());

beforeEach(async () => {
	await page.viewport(1280, 800);
});
afterEach(() => (document.body.innerHTML = ''));

describe('DataTable, as the apps use it', () => {
	it('draws 36px rows and header, 32px when dense', async () => {
		const { rerender } = render(Fixture, { rows: HOSTS });
		for (const row of rows()) expect(row.getBoundingClientRect().height).toBe(36);
		expect(
			document.querySelector('[role="columnheader"]')!.parentElement!.getBoundingClientRect().height
		).toBe(36);
		await rerender({ rows: HOSTS, dense: true });
		for (const row of rows()) expect(row.getBoundingClientRect().height).toBe(32);
	});

	it('shows a column only once the table is that wide, whatever the window', async () => {
		const { rerender } = render(Fixture, { rows: HOSTS, width: 1100 });
		await expect.poll(headers).toContain('Site');
		// A sidebar beside it: the window is wide, the table is not.
		await rerender({ rows: HOSTS, width: 900 });
		await expect.poll(headers).not.toContain('Site');
	});

	it('gives the key column its content before the others share the rest', () => {
		render(Fixture, { rows: HOSTS, width: 900 });
		const key = document.querySelector<HTMLElement>('[role="rowgroup"] [data-cell-hint]')!;
		expect(key.scrollWidth).toBeLessThanOrEqual(key.clientWidth);
	});

	it('leads each row with its icon, and opens a row under it', async () => {
		render(Fixture, { rows: HOSTS });
		expect(document.querySelectorAll('[data-testid="lead"]').length).toBe(2);
		await page.getByRole('button', { name: 'Open static.crates.io' }).click();
		await expect.element(page.getByTestId('detail')).toHaveTextContent('static.crates.io detail');
		await page.getByRole('button', { name: 'Close static.crates.io' }).click();
		await expect.element(page.getByTestId('detail')).not.toBeInTheDocument();
	});

	it('draws no ⋯ on a row without a menu', async () => {
		render(Fixture, { rows: HOSTS, menuFor: 'b' });
		expect(page.getByRole('button', { name: 'Actions for static.crates.io' }).query()).toBeNull();
		await expect
			.element(page.getByRole('button', { name: 'Actions for index.crates.io' }))
			.toBeInTheDocument();
	});

	it("runs a row's menu from its ⋯", async () => {
		render(Fixture, { rows: HOSTS });
		await page.getByRole('button', { name: 'Actions for index.crates.io' }).click();
		await page.getByRole('menuitem', { name: 'Pause' }).click();
		await expect.element(page.getByTestId('picked')).toHaveTextContent('b');
	});

	it('is one line when empty: no header, the footer still under it', async () => {
		render(Fixture, { rows: [] });
		await expect.element(page.getByTestId('empty')).toBeVisible();
		const header = document.querySelector('[role="columnheader"]')!.parentElement!;
		expect(header.hidden).toBe(true);
		await expect.element(page.getByTestId('footer')).toBeVisible();
	});
});
