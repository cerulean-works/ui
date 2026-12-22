import { afterEach, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { tip } from '../hint/hint.svelte.js';
import { CARD_GRACE, closeCard, shown } from './card.svelte.js';
import Fixture from './HoverCardFixture.spec.svelte';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
/** Past the warm spell a card or hint closed earlier leaves. */
const cool = () => sleep(450);
const layer = () =>
	document.querySelector<HTMLElement>(
		'body > * [data-slot="hover-card"], [data-slot="hover-card"]'
	);

afterEach(async () => {
	closeCard();
	await userEvent.unhover(document.body);
	await cool();
});

describe('card', () => {
	it('opens after the info delay, in one frame and with no animation', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		let started = 0;
		mark.addEventListener('pointerenter', () => (started = performance.now()), { once: true });
		await userEvent.hover(mark);
		await sleep(200 - (performance.now() - started));
		expect(shown.owner).toBeNull();
		await expect.poll(() => shown.owner, { timeout: 200, interval: 4 }).toBe(mark);
		expect(performance.now() - started).toBeLessThan(250 + 24);
		const box = layer();
		expect(box?.textContent).toContain('Cost detail');
		expect(getComputedStyle(box!).animationName).toBe('none');
		expect(getComputedStyle(box!).transitionDuration).toBe('0s');
	});

	it('sits under its element, left edges in line', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		await userEvent.hover(mark);
		await expect.poll(() => layer()).not.toBeNull();
		await expect
			.poll(() => Math.round(layer()!.getBoundingClientRect().left))
			.toBe(Math.round(mark.getBoundingClientRect().left));
		expect(layer()!.getBoundingClientRect().top).toBeGreaterThan(
			mark.getBoundingClientRect().bottom
		);
	});

	it('gives the element its summary and makes a plain mark focusable', () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element();
		expect(mark.getAttribute('aria-description')).toBe('$412, by part');
		expect(mark.getAttribute('tabindex')).toBe('0');
	});

	it('stays while the pointer crosses into it, and closes after the grace once it leaves', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		await userEvent.hover(mark);
		await expect.poll(() => layer()).not.toBeNull();
		await userEvent.hover(layer()!);
		await sleep(CARD_GRACE + 60);
		expect(shown.owner).toBe(mark);
		let left = 0;
		layer()!.addEventListener('pointerleave', () => (left = performance.now()), { once: true });
		await userEvent.hover(page.getByTestId('hinted').element());
		await expect.poll(() => shown.owner, { timeout: CARD_GRACE + 200, interval: 4 }).toBeNull();
		expect(performance.now() - left).toBeGreaterThanOrEqual(CARD_GRACE - 4);
	});

	it('closes on Escape', async () => {
		render(Fixture);
		await userEvent.hover(page.getByTestId('mark').element());
		await expect.poll(() => shown.owner).not.toBeNull();
		await userEvent.keyboard('{Escape}');
		expect(shown.owner).toBeNull();
	});

	it('lets Tab go on from its element when pinned', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		mark.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => shown.pinned).toBe(true);
		await userEvent.keyboard('{Tab}');
		await expect.poll(() => shown.owner).toBeNull();
		await expect.poll(() => document.activeElement?.textContent).toBe('Pause');
	});

	it('follows a scroll that moves its element, closing once it leaves the window', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		await userEvent.hover(mark);
		await expect.poll(() => shown.owner).not.toBeNull();
		const elsewhere = document.createElement('div');
		document.body.append(elsewhere);
		elsewhere.dispatchEvent(new Event('scroll'));
		document.dispatchEvent(new Event('scroll'));
		expect(shown.owner).toBe(mark);
		mark.style.position = 'relative';
		mark.style.top = '-2000px';
		document.dispatchEvent(new Event('scroll'));
		expect(shown.owner).toBeNull();
		elsewhere.remove();
	});

	it('shows on keyboard focus, and Enter opens it as a popover that gives focus back', async () => {
		render(Fixture);
		const mark = page.getByTestId('mark').element() as HTMLElement;
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(mark);
		expect(shown.owner).toBe(mark);
		await userEvent.keyboard('{Enter}');
		expect(shown.pinned).toBe(true);
		await expect
			.poll(() => document.querySelector('[role="dialog"]')?.textContent)
			.toContain('Cost detail');
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => shown.owner).toBeNull();
		expect(document.activeElement).toBe(mark);
		// Focus coming back is not a reason to open it again.
		await sleep(50);
		expect(shown.owner).toBeNull();
	});

	it('gives way to a hint the pointer moves on to', async () => {
		render(Fixture);
		await userEvent.hover(page.getByTestId('mark').element());
		await expect.poll(() => shown.owner).not.toBeNull();
		await userEvent.hover(page.getByTestId('hinted').element());
		await expect.poll(() => tip.owner).not.toBeNull();
		await expect.poll(() => shown.owner).toBeNull();
	});
});

describe('cards', () => {
	it("shows a cell's card with its data-card value, and the next one at once while warm", async () => {
		render(Fixture);
		const a = page.getByTestId('a').element() as HTMLElement;
		const b = page.getByTestId('b').element() as HTMLElement;
		await userEvent.hover(a);
		await expect.poll(() => layer()?.textContent).toContain('Row a');
		await userEvent.hover(b);
		const moved = performance.now();
		await expect.poll(() => layer()?.textContent, { interval: 4 }).toContain('Row b');
		expect(performance.now() - moved).toBeLessThan(100);
		expect(shown.owner).toBe(b);
	});

	it('opens past the row, so no cell of the table is covered', async () => {
		render(Fixture);
		const a = page.getByTestId('a').element() as HTMLElement;
		await userEvent.hover(a);
		await expect.poll(() => layer()?.textContent).toContain('Row a');
		await expect
			.poll(() => layer()!.getBoundingClientRect().left)
			.toBeGreaterThanOrEqual(a.closest('tr')!.getBoundingClientRect().right);
	});

	it('shows a focused cell its card', async () => {
		render(Fixture);
		const a = page.getByTestId('a').element() as HTMLElement;
		await userEvent.keyboard('{Tab}{Tab}{Tab}');
		expect(document.activeElement).toBe(a);
		await expect.poll(() => layer()?.textContent).toContain('Row a');
	});
});

describe('cards, marking cells', () => {
	it('makes cells focusable and gives them their summary, rows added later too', async () => {
		render(Fixture);
		const a = page.getByTestId('a').element();
		expect(a.getAttribute('tabindex')).toBe('0');
		expect(a.getAttribute('aria-description')).toBe('Row a');
		const late = document.createElement('td');
		late.dataset.card = 'c';
		a.parentElement!.append(late);
		await expect.poll(() => late.getAttribute('aria-description')).toBe('Row c');
		expect(late.getAttribute('tabindex')).toBe('0');
	});
});
