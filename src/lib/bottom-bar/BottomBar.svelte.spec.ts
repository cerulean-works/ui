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

	it('holds one height while typing', async () => {
		await mount();
		press('k', { metaKey: true });
		await settled();
		const heights: number[] = [];
		for (const key of ['g', 'i', 't']) {
			await userEvent.keyboard(key);
			await new Promise((r) => requestAnimationFrame(r));
			heights.push(bar().getBoundingClientRect().height);
		}
		expect(new Set(heights).size).toBe(1);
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

	it('opened from its own field, keeps focus there when Escape closes it', async () => {
		const { palette } = await mount();
		field().focus();
		await vi.waitFor(() => expect(palette.open).toBe(true));
		await userEvent.keyboard('{Escape}');
		expect(palette.open).toBe(false);
		await new Promise((r) => setTimeout(r, MOTION.base + 40));
		expect(document.activeElement).toBe(field());
		// A click on the focused field opens it again; a second Escape gives the page its keys.
		await userEvent.click(field());
		await vi.waitFor(() => expect(palette.open).toBe(true));
		await userEvent.keyboard('{Escape}');
		// Closed with focus in the field: Enter opens it, rather than running a row not shown.
		await userEvent.keyboard('{Enter}');
		await vi.waitFor(() => expect(palette.open).toBe(true));
		await userEvent.keyboard('{Escape}');
		await userEvent.keyboard('{Escape}');
		expect(document.activeElement).not.toBe(field());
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
});
