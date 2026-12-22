import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import DataTableFixture from './DataTableFixture.spec.svelte';
import '../../routes/layout.css';

const state = () => JSON.parse(page.getByTestId('state').element().textContent ?? '{}');
const names = () =>
	[...document.querySelectorAll('[role="rowgroup"] [role="row"]')].map((row) =>
		row.querySelector('[role="cell"]:nth-child(2)')?.textContent?.trim()
	);
const header = (name: string) => page.getByRole('columnheader', { name });
const box = (name: string) => page.getByRole('checkbox', { name });
const row = (name: string) => page.getByRole('row').filter({ hasText: name });

describe('DataTable sorting', () => {
	it('sorts a figure high to low first, then low to high, then not at all', async () => {
		render(DataTableFixture);
		const gpus = page.getByRole('button', { name: 'GPUs' });
		await gpus.click();
		expect(names()).toEqual(['sft-run-10', 'sft-run-2', 'eval-run-3', 'dpo-run-1']);
		await expect.element(header('GPUs')).toHaveAttribute('aria-sort', 'descending');
		await gpus.click();
		expect(names()).toEqual(['eval-run-3', 'sft-run-2', 'sft-run-10', 'dpo-run-1']);
		await expect.element(header('GPUs')).toHaveAttribute('aria-sort', 'ascending');
		await gpus.click();
		expect(names()).toEqual(['sft-run-2', 'sft-run-10', 'dpo-run-1', 'eval-run-3']);
		expect(state().sort).toBeNull();
	});

	it('sorts text naturally, A to Z first', async () => {
		render(DataTableFixture);
		await page.getByRole('button', { name: 'Name' }).click();
		expect(names()).toEqual(['dpo-run-1', 'eval-run-3', 'sft-run-2', 'sft-run-10']);
		expect(state().sort).toEqual({ id: 'name', desc: false });
	});

	it('gives a column with `sortable: false` no sort button', async () => {
		render(DataTableFixture);
		await expect.element(header('Project')).toBeVisible();
		expect(page.getByRole('button', { name: 'Project' }).elements()).toHaveLength(0);
	});
});

describe('DataTable selection', () => {
	it('checks a row on a click, and a range on a shift-click', async () => {
		render(DataTableFixture);
		await box('Select sft-run-2').click();
		expect(state().selected).toEqual(['r1']);
		await box('Select dpo-run-1').click({ modifiers: ['Shift'] });
		expect(state().selected).toEqual(['r1', 'r2', 'r3']);
		await box('Select sft-run-10').click();
		expect(state().selected).toEqual(['r1', 'r3']);
	});

	it('ticks one row on a click with no ⇧ after a shift-click (as X does)', async () => {
		render(DataTableFixture);
		await box('Select sft-run-2').click();
		await box('Select dpo-run-1').click({ modifiers: ['Shift'] });
		expect(state().selected).toEqual(['r1', 'r2', 'r3']);
		(box('Select sft-run-2').element() as HTMLElement).click();
		await expect.poll(() => state().selected).toEqual(['r2', 'r3']);
		// ⇧ with another key on the box (⇧ Tab, ⇧ ↓) is no shift-tick later.
		const first = box('Select sft-run-2').element() as HTMLElement;
		first.focus();
		await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
		first.click();
		await expect.poll(() => state().selected).toEqual(['r1', 'r2', 'r3']);
		(box('Select dpo-run-1').element() as HTMLElement).click();
		await expect.poll(() => state().selected).toEqual(['r1', 'r2']);
	});

	it('checks a row and all rows with Space', async () => {
		render(DataTableFixture);
		(box('Select sft-run-2').element() as HTMLElement).focus();
		await userEvent.keyboard(' ');
		expect(state().selected).toEqual(['r1']);
		(box('Select all rows').element() as HTMLElement).focus();
		await userEvent.keyboard(' ');
		expect(state().selected.length).toBeGreaterThan(1);
		await userEvent.keyboard(' ');
		expect(state().selected).toEqual([]);
	});

	it('selects a range on a shift-click anywhere on a row', async () => {
		render(DataTableFixture);
		await box('Select sft-run-2').click();
		await row('eval-run-3').click({ modifiers: ['Shift'] });
		expect(state().selected).toEqual(['r1', 'r2', 'r3', 'r4']);
		expect(state().opened).toBeNull();
	});

	it('selects a range on a shift-click in a selection-only table inside a focusable panel', async () => {
		render(DataTableFixture, { clickable: false, inPanel: true });
		await box('Select sft-run-2').click();
		await row('eval-run-3')
			.getByText('eval-run-3')
			.click({ modifiers: ['Shift'] });
		expect(state().selected).toEqual(['r1', 'r2', 'r3', 'r4']);
	});

	it('shows some rows checked as indeterminate, and selects all, then none', async () => {
		render(DataTableFixture);
		const all = box('Select all rows');
		await box('Select sft-run-10').click();
		await expect.element(all).toHaveAttribute('aria-checked', 'mixed');
		await all.click();
		expect(state().selected).toEqual(['r1', 'r2', 'r3', 'r4']);
		await expect.element(all).toHaveAttribute('aria-checked', 'true');
		await all.click();
		expect(state().selected).toEqual([]);
		await expect.element(all).toHaveAttribute('aria-checked', 'false');
	});

	it('marks checked rows as selected', async () => {
		render(DataTableFixture);
		await box('Select eval-run-3').click();
		await expect.element(row('eval-run-3')).toHaveAttribute('aria-selected', 'true');
	});
});

describe('DataTable row clicks', () => {
	it('opens a row on a click, but not from its checkbox', async () => {
		render(DataTableFixture);
		await box('Select dpo-run-1').click();
		expect(state().opened).toBeNull();
		await row('eval-run-3').click();
		await expect.poll(() => state().opened).toBe('r4');
	});
});

describe('DataTable resizing', () => {
	/** A drag on the handle by `dx`, as the pointer events a mouse sends (pointer 1). */
	function drag(handle: Element, dx: number) {
		const { x, y } = handle.getBoundingClientRect();
		const at = (type: string, clientX: number) =>
			handle.dispatchEvent(
				new PointerEvent(type, { bubbles: true, button: 0, pointerId: 1, clientX, clientY: y })
			);
		at('pointerdown', x);
		at('pointermove', x + dx);
		at('pointerup', x + dx);
	}

	it('sets the column width by dragging its header edge', async () => {
		render(DataTableFixture);
		const handle = page.getByRole('separator', { name: 'Resize Name' }).element();
		const before = Math.round(header('Name').element().getBoundingClientRect().width);
		drag(handle, 40);
		await expect.poll(() => state().widths).toEqual({ name: before + 40 });
		await expect
			.poll(() => Math.round(header('Name').element().getBoundingClientRect().width))
			.toBe(before + 40);
	});

	it('stops at the column’s minWidth', async () => {
		render(DataTableFixture);
		drag(page.getByRole('separator', { name: 'Resize GPUs' }).element(), -500);
		await expect.poll(() => state().widths).toEqual({ gpus: 48 });
	});

	it('resizes with the arrow keys and resets on a double-click', async () => {
		render(DataTableFixture);
		const handle = page.getByRole('separator', { name: 'Resize GPUs' });
		drag(handle.element(), -500);
		await expect.poll(() => state().widths).toEqual({ gpus: 48 });
		handle.element().focus();
		await userEvent.keyboard('{ArrowRight}');
		expect(state().widths).toEqual({ gpus: 64 });
		await handle.dblClick();
		expect(state().widths).toEqual({});
	});
});

describe('DataTable columns menu', () => {
	it('hides and shows a column', async () => {
		render(DataTableFixture);
		await page.getByRole('button', { name: 'Columns' }).click();
		const project = page.getByRole('menuitemcheckbox', { name: 'Project' });
		await expect.element(project).toHaveAttribute('aria-checked', 'true');
		await project.click();
		expect(state().hidden).toEqual(['project']);
		await expect.element(header('Project')).not.toBeInTheDocument();
		await project.click();
		expect(state().hidden).toEqual([]);
		await expect.element(header('Project')).toBeVisible();
	});

	it('lets the sort go when the sorted column is hidden', async () => {
		render(DataTableFixture);
		await header('GPUs').getByRole('button').click();
		expect(state().sort).toEqual({ id: 'gpus', desc: true });
		await page.getByRole('button', { name: 'Columns' }).click();
		await page.getByRole('menuitemcheckbox', { name: 'GPUs' }).click();
		expect(state().sort).toBeNull();
	});

	it('leaves out columns that cannot be hidden', async () => {
		render(DataTableFixture);
		await page.getByRole('button', { name: 'Columns' }).click();
		await expect.element(page.getByRole('menuitemcheckbox', { name: 'GPUs' })).toBeVisible();
		expect(page.getByRole('menuitemcheckbox', { name: 'Name' }).elements()).toHaveLength(0);
	});
});

describe('DataTable header keyboard', () => {
	it('tabs through select all, each sort button and resize edge, then the columns menu', async () => {
		render(DataTableFixture);
		page.getByRole('button', { name: 'Before' }).element().focus();
		const order: string[] = [];
		for (let i = 0; i < 8; i++) {
			await userEvent.tab();
			const el = document.activeElement!;
			order.push(el.getAttribute('aria-label') ?? el.textContent?.trim() ?? '');
		}
		expect(order).toEqual([
			'Select all rows',
			'Name',
			'Resize Name',
			'Resize Project',
			'GPUs',
			'Resize GPUs',
			'Columns',
			'Select sft-run-2'
		]);
	});

	it('sorts from the keyboard', async () => {
		render(DataTableFixture);
		page.getByRole('button', { name: 'Name' }).element().focus();
		await userEvent.keyboard('{Enter}');
		expect(state().sort).toEqual({ id: 'name', desc: false });
	});
});
