import '../../routes/layout.css';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet } from 'svelte';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import Stack from './Stack.svelte';

const items = ['queue', 'run', 'compare'];
const card = createRawSnippet<[string]>((name) => ({
	render: () => `<p style="height: 100%">${name()}</p>`
}));
const stack = (props: Record<string, unknown> = {}) => {
	const { container } = render(Stack<string>, {
		items,
		key: (name: string) => name,
		card,
		class: 'h-24',
		interval: 0,
		...props
	});
	return {
		root: container.querySelector<HTMLElement>('[data-slot="stack"]')!,
		cards: container.querySelector<HTMLElement>('[data-slot="stack-cards"]')!,
		on: () =>
			[...container.querySelectorAll('[data-slot="stack-marks"] span')].findIndex(
				(mark) => (mark as HTMLElement).dataset.on != null
			)
	};
};

describe('Stack', () => {
	// A smooth scroll does not run in a test frame that is not in front: land at once instead.
	beforeEach(() => {
		const scrollTo = HTMLElement.prototype.scrollTo as (options: ScrollToOptions) => void;
		vi.spyOn(HTMLElement.prototype, 'scrollTo').mockImplementation(function (
			this: HTMLElement,
			options?: ScrollToOptions | number
		) {
			scrollTo.call(this, { ...(options as ScrollToOptions), behavior: 'instant' });
		});
		return () => vi.restoreAllMocks();
	});

	it('gives every card the whole box and marks the first as on show', () => {
		const { cards, on } = stack();
		expect(cards.children).toHaveLength(3);
		for (const child of cards.children) expect(child.clientHeight).toBe(cards.clientHeight);
		expect(on()).toBe(0);
	});

	it('shows no marks and takes no focus with one card', () => {
		const { root, cards } = stack({ items: ['run'] });
		expect(root.querySelector('[data-slot="stack-marks"]')).toBeNull();
		expect(cards.hasAttribute('tabindex')).toBe(false);
	});

	it('marks the card a scroll lands on', async () => {
		const { cards, on } = stack();
		cards.scrollTo({ top: (cards.children[2] as HTMLElement).offsetTop, behavior: 'instant' });
		await expect.poll(on).toBe(2);
	});

	it('moves to the next card by itself, and back to the first after the last', async () => {
		const { on } = stack({ interval: 150 });
		await expect.poll(on, { timeout: 3000 }).toBe(1);
		await expect.poll(on, { timeout: 3000 }).toBe(2);
		await expect.poll(on, { timeout: 3000 }).toBe(0);
	});

	it('keeps taking turns while the same cards arrive as a new list', async () => {
		const { container, rerender } = render(Stack<string>, {
			items,
			key: (name: string) => name,
			card,
			class: 'h-24',
			interval: 300
		});
		// A fresh array far more often than the interval, as an app that polls passes one.
		const feed = setInterval(() => void rerender({ items: [...items] }), 50);
		const marks = () => [...container.querySelectorAll('[data-slot="stack-marks"] span')];
		await expect
			.poll(() => marks().findIndex((m) => (m as HTMLElement).dataset.on != null), {
				timeout: 3000
			})
			.toBe(1);
		clearInterval(feed);
	});

	it('takes its next turn after one that moved nothing, as when it was hidden', async () => {
		const { root, on } = stack({ interval: 100 });
		root.style.display = 'none';
		await new Promise((r) => setTimeout(r, 400));
		root.style.display = '';
		await expect.poll(on, { timeout: 3000 }).toBe(1);
	});

	it('holds while focus is inside, whatever the pointer does', async () => {
		const { root, on } = stack({ interval: 100 });
		root.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
		root.dispatchEvent(new PointerEvent('pointerenter'));
		root.dispatchEvent(new PointerEvent('pointerleave'));
		await new Promise((r) => setTimeout(r, 500));
		expect(on()).toBe(0);
		root.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
		await expect.poll(on, { timeout: 3000 }).toBe(1);
	});

	it('holds its card while the pointer is over it', async () => {
		const { root, on } = stack({ interval: 100 });
		root.dispatchEvent(new PointerEvent('pointerenter'));
		await new Promise((r) => setTimeout(r, 500));
		expect(on()).toBe(0);
		root.dispatchEvent(new PointerEvent('pointerleave'));
		await expect.poll(on, { timeout: 3000 }).toBe(1);
	});

	it('lays the cards side by side with axis x, marks the one a scroll lands on, and moves on', async () => {
		const { cards, on } = stack({ axis: 'x', class: 'h-24 w-64' });
		for (const child of cards.children) {
			expect(child.clientWidth).toBe(cards.clientWidth);
			expect(child.clientHeight).toBe(cards.clientHeight);
		}
		expect((cards.children[1] as HTMLElement).offsetTop).toBe(
			(cards.children[0] as HTMLElement).offsetTop
		);
		cards.scrollTo({ left: (cards.children[2] as HTMLElement).offsetLeft, behavior: 'instant' });
		await expect.poll(on).toBe(2);
		expect(cards.scrollWidth).toBeGreaterThan(cards.clientWidth);
		// The marks run along the bottom edge, in a row.
		const marks = [...cards.parentElement!.querySelectorAll('[data-slot="stack-marks"] span')];
		const [first, second] = marks.map((mark) => mark.getBoundingClientRect());
		expect(second.left).toBeGreaterThan(first.right - 1);
		expect(second.top).toBe(first.top);
	});

	it('takes its turns sideways with axis x', async () => {
		const { cards, on } = stack({ axis: 'x', class: 'h-24 w-64', interval: 150 });
		await expect.poll(on, { timeout: 3000 }).toBe(1);
		expect(cards.scrollLeft).toBe((cards.children[1] as HTMLElement).offsetLeft);
		expect(cards.scrollTop).toBe(0);
	});

	it('takes its turns at once for a viewer who asked for less motion', async () => {
		vi.spyOn(window, 'matchMedia').mockImplementation(
			(query: string) => ({ matches: query.includes('reduce') }) as MediaQueryList
		);
		const { cards, on } = stack({ interval: 150 });
		await expect.poll(on, { timeout: 3000 }).toBe(1);
		await expect.poll(on, { timeout: 3000 }).toBe(2);
		await expect.poll(on, { timeout: 3000 }).toBe(0);
		expect(cards.getAnimations()).toHaveLength(0);
	});

	it('keeps a card on show when the list gets shorter', async () => {
		const { container, rerender } = render(Stack<string>, {
			items,
			key: (name: string) => name,
			card,
			class: 'h-24',
			interval: 0,
			at: 2
		});
		await rerender({ items: ['queue', 'run'] });
		const marks = [...container.querySelectorAll('[data-slot="stack-marks"] span')];
		expect(marks.filter((m) => (m as HTMLElement).dataset.on != null)).toHaveLength(1);
		await rerender({ items: ['queue'] });
		expect(container.querySelector('[data-slot="stack-marks"]')).toBeNull();
		expect(container.querySelectorAll('[data-slot="stack-card"]')).toHaveLength(1);
	});
});
