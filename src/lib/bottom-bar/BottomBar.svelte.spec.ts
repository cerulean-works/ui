import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Keymap, type Place } from '../keys/keymap.svelte.js';
import { MOTION } from '../motion/motion.js';
import { PaletteController } from '../palette/controller.svelte.js';
import BottomBarFixture from './BottomBarFixture.spec.svelte';
import '../../routes/layout.css';

const PLACES: Place[] = [
	{ id: 'home', label: 'Home', href: '/', icon: 'house', key: 'G H' },
	{ id: 'sites', label: 'Sites', href: '/sites', icon: 'globe' },
	{ id: 'site', label: 'github', href: '/sites/github', parent: 'sites' },
	{ id: 'settings', label: 'Settings', href: '/settings', icon: 'settings', key: 'G S' },
	{ id: 'nodes', label: 'Nodes', href: '/nodes', nav: false }
];

async function mount(path = '/sites/github') {
	const navigate = vi.fn();
	const keymap = new Keymap({ navigate, places: PLACES });
	const palette = new PaletteController({ keymap, variant: 'bar' });
	palette.source({
		id: 'sites',
		items: () =>
			['github', 'gitlab', 'codeberg', 'sourcehut', 'gitea'].map((name) => ({
				id: name,
				label: name,
				group: 'Sites',
				href: `/sites/${name}`
			}))
	});
	render(BottomBarFixture, { keymap, palette, path });
	await Promise.resolve();
	return { navigate, palette };
}

const bar = () => document.querySelector<HTMLElement>('[data-palette-bar]')!;
const rows = () => bar().querySelector<HTMLElement>('.rows')!;
const field = () => bar().querySelector<HTMLInputElement>('input')!;
const links = () => [...bar().querySelectorAll<HTMLAnchorElement>('nav a')];
const settled = () => new Promise((r) => setTimeout(r, MOTION.base + 60));
const press = (key: string, init: KeyboardEventInit = {}) =>
	window.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
	);

beforeEach(async () => {
	await page.viewport(1280, 800);
});
afterEach(() => (document.body.innerHTML = ''));

describe('BottomBar', () => {
	it('lists the top-level places, the one the path is in marked', async () => {
		await mount();
		expect(links().map((a) => a.textContent?.trim())).toEqual(['Home', 'Sites', 'Settings']);
		const current = links().filter((a) => a.getAttribute('aria-current') === 'page');
		expect(current.map((a) => a.getAttribute('href'))).toEqual(['/sites']);
		expect(document.querySelector('[data-testid="status"]')).not.toBeNull();
		// What floats at the foot (toasts) keeps clear of it.
		expect(document.documentElement.style.getPropertyValue('--bottom-bar-clear')).toBe('72px');
	});

	it('sits closed as one 44px row at the foot of the window', async () => {
		await mount();
		await settled();
		expect(rows().getBoundingClientRect().height).toBe(0);
		const box = bar().getBoundingClientRect();
		// The row and the shell's 1px border, 12px above the window's foot.
		expect(box.height).toBe(46);
		expect(window.innerHeight - box.bottom).toBe(12);
	});

	it('opens on ⌘ K in 140ms, the field focused and the places folded', async () => {
		const { palette } = await mount();
		press('k', { metaKey: true });
		await vi.waitFor(() => expect(palette.open).toBe(true));
		expect(getComputedStyle(rows()).transitionDuration.split(',')[0].trim()).toBe('0.14s');
		await vi.waitFor(() => expect(document.activeElement).toBe(field()));
		await settled();
		expect(rows().getBoundingClientRect().height).toBeGreaterThan(100);
		const folds = [...bar().querySelectorAll('.fold')];
		expect(folds.length).toBe(2);
		for (const fold of folds) expect(fold.hasAttribute('inert')).toBe(true);
		await settled();
		expect(folds.map((f) => f.getBoundingClientRect().width)).toEqual([0, 0]);
	});

	it('eases to its rows as typing narrows them, leaving no empty band (Harry)', async () => {
		await mount();
		press('k', { metaKey: true });
		await settled();
		const opened = bar().getBoundingClientRect().height;
		await userEvent.keyboard('codeb');
		await settled();
		const narrowed = bar().getBoundingClientRect().height;
		expect(narrowed).toBeLessThan(opened - 100);
		// The one row sits right above the field, and the list's top right above the row.
		const option = bar().querySelector<HTMLElement>('[role="option"]')!.getBoundingClientRect();
		expect(option.top - bar().getBoundingClientRect().top).toBeLessThan(60);
	});

	it('keeps a few rows by the field, at the list foot', async () => {
		await mount();
		press('k', { metaKey: true });
		await settled();
		await userEvent.keyboard('codeb');
		await new Promise((r) => requestAnimationFrame(r));
		const options = [...bar().querySelectorAll<HTMLElement>('[role="option"]')];
		expect(options.length).toBe(1);
		const gap = field().getBoundingClientRect().top - options[0].getBoundingClientRect().bottom;
		expect(gap).toBeLessThan(80);
	});

	it('opens on /, closes on Escape and gives focus back', async () => {
		const { palette } = await mount();
		const button = document.querySelector<HTMLButtonElement>('[data-testid="page-button"]')!;
		button.focus();
		press('/');
		await vi.waitFor(() => expect(document.activeElement).toBe(field()));
		expect(field().value).toBe('');
		await userEvent.keyboard('{Escape}');
		expect(palette.open).toBe(false);
		await vi.waitFor(() => expect(document.activeElement).toBe(button));
	});

	it('folds when keyboard focus leaves it for the page', async () => {
		const { palette } = await mount();
		await userEvent.click(field());
		expect(palette.open).toBe(true);
		document.querySelector<HTMLButtonElement>('[data-testid="page-button"]')!.focus();
		await vi.waitFor(() => expect(palette.open).toBe(false));
	});

	it('opens on a click in the field and closes on a press outside', async () => {
		const { palette } = await mount();
		await userEvent.click(field());
		expect(palette.open).toBe(true);
		await userEvent.click(page.getByTestId('page-text'));
		expect(palette.open).toBe(false);
	});

	it('goes to a place on pointerdown', async () => {
		const { navigate } = await mount();
		links()[2].dispatchEvent(
			new PointerEvent('pointerdown', { button: 0, bubbles: true, pointerType: 'mouse' })
		);
		expect(navigate).toHaveBeenCalledWith('/settings');
	});

	it("takes a long level's own height when opened straight into it", async () => {
		const { palette } = await mount();
		palette.show({
			id: 'filter',
			label: 'Filter',
			items: () =>
				Array.from({ length: 30 }, (_, i) => ({ id: `f${i}`, label: `Value ${i}`, group: '' }))
		});
		const list = () => bar().querySelector<HTMLElement>('[role="listbox"]')!;
		await vi.waitFor(() => expect(list().getBoundingClientRect().height).toBeGreaterThan(300));
	});

	describe("the list's height, frame by frame", () => {
		// The height is set on the list's scroller, not on the listbox inside it.
		const scroller = () =>
			bar()
				.querySelector<HTMLElement>('[role="listbox"]')!
				.closest<HTMLElement>('.overflow-y-auto')!;
		const level = (n: number) => ({
			id: `level-${n}`,
			label: `Level ${n}`,
			items: () =>
				Array.from({ length: n }, (_, i) => ({ id: `v${i}`, label: `Value ${i}`, group: '' }))
		});
		// The list's own height changes at once; the clip around it, anchored to the field, eases.
		const clip = () => bar().querySelector<HTMLElement>('.rows')!;
		async function frames(count = 24, of: () => number = () => scroller().offsetHeight) {
			const heights: number[] = [];
			for (let f = 0; f < count; f++) {
				await new Promise((r) => requestAnimationFrame(r));
				// No list (an input level, closed): no height.
				heights.push(bar().querySelector('[role="listbox"]') ? of() : 0);
			}
			return heights;
		}

		it('opens at its rows height, never above it', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			const heights = await frames();
			const final = heights.at(-1)!;
			expect(final).toBeLessThan(200);
			expect(Math.max(...heights)).toBeLessThanOrEqual(final + 1);
		});

		it('eases from one level to the next, never above the taller', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			await frames();
			const before = clip().offsetHeight;
			palette.enter({
				key: 'x',
				item: { id: 'x', label: 'x', group: '', level: () => level(30) }
			} as never);
			// The row by the field, measured from the field: in place from the key's frame on.
			const fromField = () => {
				const options = bar().querySelectorAll('[role="option"]');
				return Math.round(
					field().getBoundingClientRect().top -
						options[options.length - 1].getBoundingClientRect().bottom
				);
			};
			const offsets: number[] = [];
			const heights: number[] = [];
			for (let f = 0; f < 24; f++) {
				await new Promise((r) => requestAnimationFrame(r));
				offsets.push(fromField());
				heights.push(clip().offsetHeight);
			}
			expect(new Set(offsets).size).toBe(1);
			const after = heights.at(-1)!;
			expect(after).toBeGreaterThan(before + 100);
			expect(Math.max(...heights)).toBeLessThanOrEqual(after + 1);
			// Its edge eased: some frame sits strictly between the two heights.
			expect(heights.some((h) => h > before + 10 && h < after - 10)).toBe(true);
		});

		it('eases back down on leaving the level, never above where it was', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			await frames();
			palette.enter({
				key: 'x',
				item: { id: 'x', label: 'x', group: '', level: () => level(30) }
			} as never);
			await frames();
			const tall = clip().offsetHeight;
			palette.up();
			const heights = await frames(24, () => clip().offsetHeight);
			const short = heights.at(-1)!;
			expect(short).toBeLessThan(tall - 100);
			expect(Math.max(...heights)).toBeLessThanOrEqual(tall + 1);
			expect(heights.some((h) => h > short + 10 && h < tall - 10)).toBe(true);
		});

		const into = (palette: PaletteController, next: object) =>
			palette.enter({
				key: 'x',
				item: { id: 'x', label: 'x', group: '', level: () => next }
			} as never);

		it('leaving an input level, comes back at its rows height, never above it', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			await frames();
			into(palette, {
				id: 'in',
				label: 'Value',
				input: { ops: ['≥'], placeholder: 'n', apply: () => true }
			});
			await frames();
			palette.up();
			const heights = (await frames()).filter(Boolean);
			expect(Math.max(...heights)).toBeLessThanOrEqual(heights.at(-1)! + 1);
		});

		it('folds shut with its rows as they were, the clip easing to nothing', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			await frames();
			const byField = () => [...bar().querySelectorAll('[role="option"]')].at(-1)?.textContent;
			const last = byField();
			palette.close();
			const rows: (string | null | undefined)[] = [];
			const clips: number[] = [];
			for (let f = 0; f < 12; f++) {
				await new Promise((r) => requestAnimationFrame(r));
				rows.push(byField());
				clips.push(clip().offsetHeight);
			}
			// The rows stay what they were while any of them shows.
			expect(rows.slice(0, 6).every((r) => r === last)).toBe(true);
			expect(clips[0]).toBeGreaterThan(0);
			expect(clips.at(-1)).toBe(0);
		});

		it('reopened straight into a loading level, waits before its sketch, and loops no observer', async () => {
			const errors: string[] = [];
			const onerror = (e: ErrorEvent) => errors.push(e.message);
			window.addEventListener('error', onerror);
			const { palette } = await mount();
			palette.show(level(6));
			await frames();
			palette.close();
			await frames(12);
			palette.show({ id: 'slow', label: 'Slow', load: () => new Promise(() => {}) });
			// Shown, not only there: it is in the list from the start, hidden until its time.
			const sketch = () =>
				!!bar().querySelector('[aria-hidden="true"] .rounded-full.bg-muted')?.getClientRects()
					.length;
			await new Promise((r) => setTimeout(r, 120));
			expect(sketch()).toBe(false);
			await vi.waitFor(() => expect(sketch()).toBe(true), { timeout: 600 });
			await frames(6);
			window.removeEventListener('error', onerror);
			expect(errors.filter((m) => m.includes('ResizeObserver'))).toEqual([]);
		});

		it('entering a level that loads, holds its height until the rows come, then eases once', async () => {
			const { palette } = await mount();
			palette.show(level(6));
			await frames();
			const before = clip().offsetHeight;
			palette.enter({
				key: 'x',
				item: {
					id: 'x',
					label: 'x',
					group: '',
					level: () => ({
						id: 'later',
						label: 'Later',
						load: () =>
							new Promise((r) =>
								setTimeout(
									() =>
										r(
											Array.from({ length: 20 }, (_, i) => ({
												id: `l${i}`,
												label: `Later ${i}`,
												group: ''
											}))
										),
									150
								)
							)
					})
				}
			} as never);
			const heights = await frames(30, () => clip().offsetHeight);
			// Never dips below where it was while the answer is out.
			expect(Math.min(...heights)).toBeGreaterThanOrEqual(before - 1);
			expect(heights.at(-1)!).toBeGreaterThan(before + 100);
		});

		it('opened straight into a loading level, shows its padding, never the cap', async () => {
			const { palette } = await mount();
			palette.show({ id: 'slow', label: 'Slow', load: () => new Promise(() => {}) });
			const heights = (await frames(10)).filter(Boolean);
			expect(Math.max(...heights)).toBeLessThan(60);
		});

		it('takes the height of an answer that comes later, rows or none, with nothing typed', async () => {
			const { palette } = await mount();
			palette.show(level(3));
			await frames();
			const later = (n: number) => ({
				id: `later-${n}`,
				label: 'Later',
				load: () =>
					new Promise((r) =>
						setTimeout(
							() =>
								r(
									Array.from({ length: n }, (_, i) => ({
										id: `l${i}`,
										label: `Later ${i}`,
										group: ''
									}))
								),
							60
						)
					)
			});
			into(palette, later(30));
			const many = (await frames(30)).at(-1)!;
			expect(many).toBeGreaterThan(300);
			palette.up();
			await frames();
			into(palette, later(0));
			const none = (await frames(30)).at(-1)!;
			expect(none).toBeLessThan(140);
		});
	});
});
