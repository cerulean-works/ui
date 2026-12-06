import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import DialogFixture from './DialogFixture.spec.svelte';

describe('Dialog', () => {
	it('opens from its trigger, closes on Esc and gives focus back to the trigger', async () => {
		render(DialogFixture);
		const trigger = page.getByRole('button', { name: 'Rename run' });
		await trigger.click();
		const dialog = page.getByRole('dialog', { name: 'Rename run' });
		await expect.element(dialog).toBeVisible();

		await userEvent.keyboard('{Escape}');
		await expect.element(dialog).not.toBeInTheDocument();
		await expect.element(trigger).toHaveFocus();
	});

	it('draws a labelled close button that closes it', async () => {
		render(DialogFixture);
		await page.getByRole('button', { name: 'Rename run' }).click();
		await page.getByRole('button', { name: 'Close', exact: true }).click();
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});
});
