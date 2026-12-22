import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import DropdownMenuFixture from './DropdownMenuFixture.spec.svelte';
// The dimming is CSS: load the theme as an app would.
import '../../routes/layout.css';

describe('DropdownMenu', () => {
	it('opens on click and moves the highlight with the arrow keys', async () => {
		render(DropdownMenuFixture);
		await page.getByRole('button', { name: 'Actions' }).click();
		await expect.element(page.getByRole('menu')).toBeVisible();

		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('menuitem', { name: 'Rename' })).toHaveFocus();
		await userEvent.keyboard('{ArrowDown}');
		await expect.element(page.getByRole('menuitem', { name: 'Copy run ID' })).toHaveFocus();
	});

	it('opens a submenu with ArrowRight and dims the parent beside it', async () => {
		render(DropdownMenuFixture);
		await page.getByRole('button', { name: 'Actions' }).click();
		await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
		const subTrigger = page.getByRole('menuitem', { name: 'Move to' });
		await expect.element(subTrigger).toHaveFocus();

		await userEvent.keyboard('{ArrowRight}');
		await expect.element(page.getByRole('menuitem', { name: 'baselines' })).toHaveFocus();
		await expect.element(subTrigger).toHaveAttribute('data-state', 'open');
		const rename = page.getByRole('menuitem', { name: 'Rename' }).element();
		await expect.poll(() => getComputedStyle(rename).opacity).toBe('0.6');
		expect(getComputedStyle(subTrigger.element()).opacity).toBe('1');
	});

	it('opens in one frame, with 32px rows, as Linear', async () => {
		render(DropdownMenuFixture);
		await page.getByRole('button', { name: 'Actions' }).click();
		const menu = page.getByRole('menu').element();
		expect(menu.getAnimations({ subtree: true }).filter((a) => a.playState === 'running')).toEqual(
			[]
		);
		const rename = page.getByRole('menuitem', { name: 'Rename' }).element();
		expect(rename.getBoundingClientRect().height).toBe(32);
	});

	it('gives a bare transition the interface curve', async () => {
		render(DropdownMenuFixture);
		const trigger = page.getByRole('button', { name: 'Actions' }).element();
		const style = getComputedStyle(trigger);
		expect(style.transitionDuration).toBe('0.12s');
		expect(style.transitionTimingFunction).toBe('cubic-bezier(0.2, 0.8, 0.2, 1)');
	});

	it('draws the shortcut as keycaps', async () => {
		render(DropdownMenuFixture);
		await page.getByRole('button', { name: 'Actions' }).click();
		const rename = page.getByRole('menuitem', { name: 'Rename' }).element();
		expect(rename.querySelector('kbd')?.textContent?.trim()).toBe('R');
	});
});
