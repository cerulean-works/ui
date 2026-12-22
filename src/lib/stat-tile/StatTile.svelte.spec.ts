import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import StatTile from './StatTile.svelte';

describe('StatTile', () => {
	it('names a plain tile by its title, as a group', async () => {
		render(StatTile, { title: 'GPUs in use', value: 213, total: 256 });
		await expect.element(page.getByRole('group', { name: 'GPUs in use' })).toBeVisible();
	});

	it('reads a linked tile’s title, figure and direction, not the title alone', async () => {
		render(StatTile, { title: 'Bytes today', value: '2.1', unit: 'TB', delta: '-3', href: '#' });
		const link = page.getByRole('link').element();
		expect(link.getAttribute('aria-label')).toBeNull();
		expect(link.textContent).toMatch(/Bytes today:.*2\.1.*TB.*down.*3/s);
	});

	it('reads its meter as a percent', async () => {
		render(StatTile, { title: 'Credits', value: 42, meter: 0.42 });
		await expect.element(page.getByRole('meter')).toHaveAttribute('aria-valuetext', '42%');
	});

	it('draws its title for a figure no unit names, and only then', async () => {
		render(StatTile, { title: 'eval/loss', titled: true, value: '2.023' });
		await expect.element(page.getByText('eval/loss', { exact: true })).toBeVisible();
		render(StatTile, { title: 'GPUs in use', value: 213, unit: 'GPUs' });
		expect(page.getByText('GPUs in use', { exact: true }).query()).toBeNull();
	});
});
