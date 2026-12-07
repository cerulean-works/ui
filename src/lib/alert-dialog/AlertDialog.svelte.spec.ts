import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import AlertDialogFixture from './AlertDialogFixture.spec.svelte';

describe('AlertDialog', () => {
	it('opens with focus on Cancel, so Enter never confirms by accident', async () => {
		render(AlertDialogFixture);
		await page.getByRole('button', { name: 'Delete run' }).click();
		await expect.element(page.getByRole('alertdialog')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Keep run' })).toHaveFocus();
	});
});
