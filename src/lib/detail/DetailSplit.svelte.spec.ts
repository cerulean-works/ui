import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { MOTION } from '../motion/motion.js';
import DetailSplitFixture from './DetailSplitFixture.spec.svelte';
import { detailPane } from './pane.svelte.js';
import '../../routes/layout.css';

const aside = () => document.querySelector<HTMLElement>('aside')!;
const width = () => aside().getBoundingClientRect().width;
const settled = () => new Promise((r) => setTimeout(r, MOTION.base + 60));
const press = (key: string) =>
	window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

beforeEach(async () => {
	detailPane.open = true;
	await page.viewport(1280, 800);
});
afterEach(() => (document.body.innerHTML = ''));

describe('DetailSplit', () => {
	it('shows the pane at the right, its width a share of the window, its rows 40px', async () => {
		render(DetailSplitFixture);
		// clamp(280px, 24vw, 400px) at 1280px.
		expect(width()).toBeCloseTo(307.2, 0);
		const rows = [...aside().querySelectorAll<HTMLElement>('[data-slot="property"]')];
		for (const row of rows) expect(row.getBoundingClientRect().height).toBe(40);
		await page.viewport(1920, 800);
		await expect.poll(width).toBe(400);
	});

	it('hides and shows on ], easing its width over 160ms', async () => {
		render(DetailSplitFixture);
		expect(getComputedStyle(aside()).transitionDuration.split(',')[0].trim()).toBe(
			`${MOTION.base / 1000}s`
		);
		press(']');
		await settled();
		expect(width()).toBe(0);
		expect(detailPane.open).toBe(false);
		press(']');
		await settled();
		expect(width()).toBeCloseTo(307.2, 0);
	});

	it('leaves ] to a field being typed in', async () => {
		render(DetailSplitFixture);
		await userEvent.type(page.getByRole('textbox', { name: 'Note' }), ']');
		expect(detailPane.open).toBe(true);
	});

	it('is toggled by its button, which says its state', async () => {
		render(DetailSplitFixture);
		const button = page.getByRole('button', { name: 'Hide properties' });
		await expect.element(button).toHaveAttribute('aria-pressed', 'true');
		await button.click();
		await expect
			.element(page.getByRole('button', { name: 'Show properties' }))
			.toHaveAttribute('aria-pressed', 'false');
	});

	it('gives focus to its toggle when ] or Esc hides it from inside', async () => {
		await page.viewport(1280, 800);
		render(DetailSplitFixture);
		detailPane.open = true;
		const inPane = page.getByTestId('in-pane').element() as HTMLElement;
		inPane.focus();
		await userEvent.keyboard(']');
		expect(detailPane.open).toBe(false);
		expect(document.activeElement?.hasAttribute('data-detail-toggle')).toBe(true);
		detailPane.open = true;
		await expect.poll(() => inPane.closest('[inert]')).toBeNull();
		inPane.focus();
		await userEvent.keyboard('{Escape}');
		expect(detailPane.open).toBe(false);
		expect(document.activeElement?.hasAttribute('data-detail-toggle')).toBe(true);
	});

	it('is a Tab stop itself, so a pane with no controls is reached', () => {
		render(DetailSplitFixture);
		const body = page.getByRole('region', { name: 'Properties' }).element();
		expect(body.getAttribute('tabindex')).toBe('0');
	});

	it('on a phone, folds its Details row on ] and Esc from inside, focus on that row', async () => {
		await page.viewport(600, 800);
		render(DetailSplitFixture);
		const row = page.getByRole('button', { name: /Details/ }).element() as HTMLElement;
		press(']');
		await expect.poll(() => row.getAttribute('aria-expanded')).toBe('true');
		const inPane = page.getByTestId('in-pane').element() as HTMLElement;
		await expect.poll(() => inPane.closest('[inert]')).toBeNull();
		inPane.focus();
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => row.getAttribute('aria-expanded')).toBe('false');
		expect(document.activeElement).toBe(row);
	});
});
