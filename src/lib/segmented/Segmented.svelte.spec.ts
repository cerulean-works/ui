import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import SegmentedFixture from './SegmentedFixture.spec.svelte';

describe('Segmented', () => {
	it('is a labelled radio group with the bound value checked', async () => {
		render(SegmentedFixture);
		await expect.element(page.getByRole('radiogroup', { name: 'Range' })).toBeVisible();
		await expect.element(page.getByRole('radio', { name: '7d' })).toBeChecked();
	});

	it('writes a click back to the bound value', async () => {
		render(SegmentedFixture);
		await page.getByRole('radio', { name: '30d' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('30d');
	});

	it('moves the choice with the arrow keys, wrapping at the ends', async () => {
		render(SegmentedFixture);
		await page.getByRole('radio', { name: '7d' }).click();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(page.getByRole('status')).toHaveTextContent('30d');
		await expect.element(page.getByRole('radio', { name: '30d' })).toHaveFocus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(page.getByRole('status')).toHaveTextContent('24h');
		await userEvent.keyboard('{ArrowLeft}');
		await expect.element(page.getByRole('status')).toHaveTextContent('30d');
	});

	it('is one tab stop: only the checked option is tabbable', async () => {
		render(SegmentedFixture);
		const radios = page.getByRole('radio').elements();
		expect(radios.map((r) => r.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
	});
});
