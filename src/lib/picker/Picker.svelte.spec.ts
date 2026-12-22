import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import PickerFixture from './PickerFixture.spec.svelte';

const filterBox = (name: string) => page.getByRole('combobox', { name });
const rowLabels = () =>
	page
		.getByRole('option')
		.elements()
		.map((el) => el.textContent?.trim());

describe('Picker', () => {
	it('opens focused on its filter box', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await expect.element(filterBox('Tag')).toHaveFocus();
	});

	it('filters as you type and picks the best match with Enter, then closes', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('bf');
		expect(rowLabels()).toEqual(['bf16']);
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('status')).toHaveTextContent('bf16');
		await expect.element(filterBox('Tag')).not.toBeInTheDocument();
		await expect.element(page.getByRole('button', { name: 'bf16' })).toBeVisible();
	});

	it('finds items by their keywords', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('128k');
		expect(rowLabels()).toEqual(['long-context']);
	});

	it('says so when nothing matches', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('zzz');
		await expect.element(page.getByText('No matches')).toBeVisible();
	});

	it('clears the filter on Esc before closing', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('bf');
		await userEvent.keyboard('{Escape}');
		await expect.element(filterBox('Tag')).toHaveValue('');
		await userEvent.keyboard('{Escape}');
		await expect.element(filterBox('Tag')).not.toBeInTheDocument();
	});

	it('chooses the row in the cursor with Space in a single picker, the filter empty', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard(' ');
		await expect.element(filterBox('Tag')).not.toBeInTheDocument();
	});

	it('ticks the row in the cursor with Space while the filter is empty', async () => {
		render(PickerFixture, { multiple: true });
		await page.getByRole('button', { name: 'sweep' }).click();
		const ticked = () => page.getByRole('status').element().textContent?.trim();
		expect(ticked()).toBe('sweep|');
		await userEvent.keyboard('{ArrowDown}');
		await userEvent.keyboard(' ');
		await expect.poll(ticked).not.toBe('sweep|');
		await expect.element(filterBox('Tags')).toHaveValue('');
	});

	it('toggles many and stays open', async () => {
		render(PickerFixture, { multiple: true });
		await page.getByRole('button', { name: 'sweep' }).click();
		await page.getByRole('option', { name: 'bf16' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('sweep,bf16|');
		await page.getByRole('option', { name: 'sweep' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('bf16|');
		await expect.element(filterBox('Tags')).toHaveFocus();
	});

	it('opens with the chosen rows first, and keeps a toggled row in place until reopened', async () => {
		render(PickerFixture, { multiple: true });
		const trigger = page.getByRole('button', { name: 'sweep' });
		await trigger.click();
		expect(rowLabels()).toEqual(['sweep', 'baseline', 'bf16', 'long-context']);

		await page.getByRole('option', { name: 'long-context' }).click();
		await page.getByRole('option', { name: 'sweep' }).click();
		expect(rowLabels()).toEqual(['sweep', 'baseline', 'bf16', 'long-context']);

		await userEvent.keyboard('{Escape}');
		await page.getByRole('button', { name: 'long-context' }).click();
		expect(rowLabels()).toEqual(['long-context', 'baseline', 'bf16', 'sweep']);
	});

	it('offers to create what was typed, last, when no label matches it exactly', async () => {
		render(PickerFixture, { multiple: true });
		await page.getByRole('button', { name: 'sweep' }).click();
		await userEvent.keyboard('base');
		expect(rowLabels()).toEqual(['baseline', 'Create “base”']);

		await userEvent.keyboard('line');
		expect(rowLabels()).toEqual(['baseline']);

		// "baseline" is a typo away: still listed, but Enter creates the new name.
		await userEvent.keyboard('-v2');
		expect(rowLabels()).toEqual(['baseline', 'Create “baseline-v2”']);
		await userEvent.keyboard('{Enter}');
		await expect
			.element(page.getByRole('status'))
			.toHaveTextContent('sweep,baseline-v2|baseline-v2');
		await expect.element(filterBox('Tags')).toHaveValue('');
	});

	it('lists in place when inline, without a trigger', async () => {
		render(PickerFixture, { multiple: true, inline: true });
		await expect.element(filterBox('Tags')).toBeVisible();
		await page.getByRole('option', { name: 'bf16' }).click();
		await expect.element(page.getByRole('status')).toHaveTextContent('sweep,bf16|');
	});

	it('forgives a typo, as the palette does', async () => {
		render(PickerFixture);
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('swepe');
		expect(rowLabels()).toEqual(['sweep']);
	});

	it('leaves Enter to Create when the best match is a different name', async () => {
		render(PickerFixture, { creates: true, start: [{ value: 'gpu-node-2', label: 'gpu-node-2' }] });
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('gpu2');
		expect(rowLabels()).toEqual(['gpu-node-2', 'Create “gpu2”']);
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('status')).toHaveTextContent('gpu2');
	});

	it('puts the keys on the best row that can be chosen', async () => {
		const start = [
			{ value: 'bank', label: 'bank', disabled: true },
			{ value: 'bank-2', label: 'bank-2' }
		];
		render(PickerFixture, { start });
		await page.getByRole('button', { name: 'Tag' }).click();
		await userEvent.keyboard('bank');
		await expect
			.element(page.getByRole('option', { name: 'bank-2' }))
			.toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('status')).toHaveTextContent('bank-2');
	});

	it('opens afresh when opened from elsewhere', async () => {
		render(PickerFixture, { multiple: true });
		const elsewhere = page.getByRole('button', { name: 'From elsewhere' });
		await elsewhere.click();
		await page.getByRole('option', { name: 'bf16' }).click();
		await filterBox('Tags').fill('swe');
		await elsewhere.click();
		await expect.element(filterBox('Tags')).not.toBeInTheDocument();
		await elsewhere.click();
		await expect.element(filterBox('Tags')).toHaveValue('');
		expect(rowLabels()).toEqual(['bf16', 'sweep', 'baseline', 'long-context']);
	});
});
