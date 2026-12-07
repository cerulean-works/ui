import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import ConfirmDialog from './ConfirmDialog.svelte';

/** A promise the test settles by hand. */
function deferred() {
	let resolve!: () => void;
	let reject!: (e: unknown) => void;
	const promise = new Promise<void>((res, rej) => ((resolve = res), (reject = rej)));
	return { promise, resolve, reject };
}

const props = { open: true, title: 'Delete run sweep-17?', confirmLabel: 'Delete', danger: true };

describe('ConfirmDialog', () => {
	it('shows pending while the action runs, then closes when it resolves', async () => {
		const action = deferred();
		render(ConfirmDialog, { ...props, onconfirm: () => action.promise });
		const confirm = page.getByRole('button', { name: 'Delete' });
		await confirm.click();
		await expect.element(confirm).toHaveAttribute('aria-busy', 'true');
		await expect.element(page.getByRole('button', { name: 'Cancel' })).toBeDisabled();

		action.resolve();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
	});

	it('stays open on Esc while pending', async () => {
		const action = deferred();
		render(ConfirmDialog, { ...props, onconfirm: () => action.promise });
		await page.getByRole('button', { name: 'Delete' }).click();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('alertdialog')).toBeVisible();
		action.resolve();
	});

	it('stays open with the error when the action rejects, and can try again', async () => {
		let calls = 0;
		render(ConfirmDialog, {
			...props,
			onconfirm: async () => {
				calls++;
				throw new Error('run is still writing checkpoints');
			}
		});
		const confirm = page.getByRole('button', { name: 'Delete' });
		await confirm.click();
		await expect
			.element(page.getByRole('alert'))
			.toHaveTextContent('Run is still writing checkpoints');
		await expect.element(page.getByRole('alertdialog')).toBeVisible();
		await expect.element(confirm).not.toHaveAttribute('aria-busy');
		await expect.element(confirm).toHaveFocus();

		await confirm.click();
		await expect.poll(() => calls).toBe(2);
	});

	it('closes at once for an action that returns nothing', async () => {
		let called = false;
		render(ConfirmDialog, { ...props, onconfirm: () => void (called = true) });
		await page.getByRole('button', { name: 'Delete' }).click();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		expect(called).toBe(true);
	});

	it('starts on Cancel, so Enter right after opening confirms nothing', async () => {
		render(ConfirmDialog, { ...props, onconfirm: () => {} });
		await expect.element(page.getByRole('button', { name: 'Cancel' })).toHaveFocus();
	});

	it('waits for the typed name before confirming, focused on the field', async () => {
		let called = false;
		render(ConfirmDialog, {
			...props,
			confirmText: 'sweep-17',
			onconfirm: () => void (called = true)
		});
		const field = page.getByRole('textbox', { name: 'Type sweep-17 to confirm' });
		const confirm = page.getByRole('button', { name: 'Delete' });
		await expect.element(field).toHaveFocus();
		await expect.element(confirm).toBeDisabled();

		await userEvent.keyboard('sweep-1');
		await expect.element(confirm).toBeDisabled();
		await userEvent.keyboard('7{Enter}');
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		expect(called).toBe(true);
	});
});
