import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it, vi } from 'vitest';
import { createRawSnippet } from 'svelte';
import ConfirmDialog from './ConfirmDialog.svelte';
import '../../routes/layout.css';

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

	it('lists what goes with it, a plain row each', async () => {
		render(ConfirmDialog, {
			...props,
			consequences: ['3 datasets (12 GB)', '2 models'],
			onconfirm: () => {}
		});
		const rows = page.getByRole('listitem');
		await expect.element(rows.first()).toHaveTextContent('3 datasets (12 GB)');
		expect(rows.elements()).toHaveLength(2);
	});

	it('asks why, gives the reason to the action, and the result after it closes', async () => {
		const onconfirm = vi.fn(async (reason: string) => ({ id: 'm1', reason }));
		const ondone = vi.fn();
		render(ConfirmDialog, {
			...props,
			title: 'Make ann an admin?',
			confirmLabel: 'Make admin',
			danger: false,
			reason: 'Role change: ann to admin',
			onconfirm,
			ondone
		});
		const field = page.getByRole('textbox', { name: 'Reason' });
		await expect.element(field).toHaveValue('Role change: ann to admin');
		await userEvent.clear(field);
		await page.getByRole('button', { name: 'Make admin' }).click();
		await expect.element(page.getByText('Say why')).toBeVisible();
		expect(onconfirm).not.toHaveBeenCalled();
		await userEvent.fill(field, 'Ann runs the lab');
		await page.getByRole('button', { name: 'Make admin' }).click();
		await expect.element(page.getByRole('alertdialog')).not.toBeInTheDocument();
		expect(onconfirm).toHaveBeenCalledWith('Ann runs the lab');
		expect(ondone).toHaveBeenCalledWith({ id: 'm1', reason: 'Ann runs the lab' });
	});

	it('holds its fields, and waits on them being ready', async () => {
		const onconfirm = vi.fn();
		const children = createRawSnippet(() => ({
			render: () => '<label>Expires <input type="date" /></label>'
		}));
		const { rerender } = render(ConfirmDialog, {
			...props,
			confirmLabel: 'Share',
			danger: false,
			ready: false,
			children,
			onconfirm
		});
		await expect.element(page.getByLabelText('Expires')).toBeVisible();
		await expect.element(page.getByRole('button', { name: 'Share' })).toBeDisabled();
		await rerender({ ready: true });
		await expect.element(page.getByRole('button', { name: 'Share' })).toBeEnabled();
	});

	it('opens on its first field, so typing fills it; lg is 512px wide', async () => {
		const children = createRawSnippet(() => ({
			render: () => '<label>Limit <input type="number" /></label>'
		}));
		await page.viewport(1280, 800);
		render(ConfirmDialog, { ...props, children, size: 'lg', onconfirm: vi.fn() });
		await expect.element(page.getByLabelText('Limit')).toHaveFocus();
		// Polled: the dialog scales in from just under its size.
		await expect
			.poll(() => page.getByRole('alertdialog').element().getBoundingClientRect().width)
			.toBe(512);
	});

	it('opens on the name field when its own children hold nothing to type in', async () => {
		const children = createRawSnippet(() => ({
			render: () => '<dl><dt>Refs</dt><dd>main</dd><input disabled aria-label="Locked" /></dl>'
		}));
		render(ConfirmDialog, {
			...props,
			children,
			reason: '',
			confirmText: 'sweep-17',
			onconfirm: vi.fn()
		});
		await expect.element(page.getByRole('textbox', { name: /sweep-17/ })).toHaveFocus();
	});
});
