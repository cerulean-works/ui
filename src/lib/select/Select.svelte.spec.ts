import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import SelectFixture from './SelectFixture.spec.svelte';

describe('Select', () => {
	it('shows the placeholder, then the chosen label, and binds the value', async () => {
		render(SelectFixture);
		const trigger = page.getByRole('combobox', { name: 'Partition' });
		await expect.element(trigger).toHaveTextContent('Partition');

		await trigger.click();
		await page.getByRole('option', { name: 'gp4d (4 days)' }).click();
		await expect.element(trigger).toHaveTextContent('gp4d (4 days)');
		await expect.element(page.getByRole('status')).toHaveTextContent('value=gp4d');
	});
});
