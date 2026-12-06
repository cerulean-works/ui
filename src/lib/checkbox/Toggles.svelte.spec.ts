import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import ToggleFixture from './ToggleFixture.spec.svelte';

describe('Checkbox and Switch', () => {
	it('toggle their bound value when clicked', async () => {
		render(ToggleFixture);
		const out = page.getByRole('status');
		await page.getByRole('checkbox', { name: 'Show archived' }).click();
		await page.getByRole('switch', { name: 'Notify' }).click();
		await expect.element(out).toHaveTextContent('archived=true notify=false');
	});

	it('toggle when their label text is clicked', async () => {
		render(ToggleFixture);
		await page.getByText('Show archived').click();
		await expect
			.element(page.getByRole('checkbox', { name: 'Show archived' }))
			.toHaveAttribute('aria-checked', 'true');
	});
});
