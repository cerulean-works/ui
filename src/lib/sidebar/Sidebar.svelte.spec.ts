import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Keymap, type Place } from '../keys/keymap.svelte.js';
import SidebarFixture from './SidebarFixture.spec.svelte';
import '../../routes/layout.css';
import { SIDEBAR_WIDTH, SidebarState } from './state.svelte.js';

async function mount(path = '/acme/projects/olive/runs', places = PLACES) {
	const navigate = vi.fn();
	const keymap = new Keymap({ navigate, places });
	const sidebar = new SidebarState();
	render(SidebarFixture, { keymap, sidebar, path });
	// The drawer's media query is read on mount.
	await Promise.resolve();
	return { navigate, sidebar };
}

const PLACES: Place[] = [
	{ id: 'inbox', label: 'Inbox', href: '/acme/inbox', icon: 'inbox', key: 'G I', count: 3 },
	{ id: 'projects', label: 'Projects', href: '/acme/projects', icon: 'folder' },
	{ id: 'olive', label: 'olive', href: '/acme/projects/olive', parent: 'projects' },
	{ id: 'olive-runs', label: 'Runs', href: '/acme/projects/olive/runs', parent: 'projects' },
	{ id: 'admin', label: 'Admin', href: '/acme/admin', when: () => false },
	{ id: 'settings', label: 'Settings', href: '/acme/settings', nav: false }
];

const rows = () => [...document.querySelectorAll<HTMLAnchorElement>('aside nav a')];
const press = (key: string) =>
	window.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));

beforeEach(async () => {
	localStorage.clear();
	await page.viewport(1280, 800);
});
afterEach(() => (document.body.innerHTML = ''));

describe('Sidebar', () => {
	it('lists the places as 28px rows, the current one marked, its siblings under its parent', async () => {
		await mount();
		expect(rows().map((a) => a.textContent?.replace(/\s+/g, ' ').trim())).toEqual([
			'Inbox 3',
			'Projects',
			'olive',
			'Runs'
		]);
		for (const a of rows()) expect(a.getBoundingClientRect().height).toBe(28);
		const current = rows().filter((a) => a.getAttribute('aria-current') === 'page');
		expect(current.map((a) => a.getAttribute('href'))).toEqual(['/acme/projects/olive/runs']);
		// Nested rows step in by one 24px slot.
		const [, projects, olive] = rows();
		const step = olive.getBoundingClientRect().left - projects.getBoundingClientRect().left;
		expect(step).toBe(24);
	});

	it('keeps children folded while neither they nor their parent is current', async () => {
		await mount('/acme/inbox');
		expect(rows().map((a) => a.getAttribute('href'))).toEqual(['/acme/inbox', '/acme/projects']);
	});

	it('hides with [ and gives the page its width in the same frame', async () => {
		const { sidebar } = await mount();
		const main = page.getByTestId('main').element() as HTMLElement;
		const before = main.getBoundingClientRect().width;
		press('[');
		// Read synchronously after Svelte flushes: no transition stands between the two states.
		await Promise.resolve();
		expect(sidebar.open).toBe(false);
		expect(document.querySelector('aside')).toBeNull();
		expect(main.getBoundingClientRect().width).toBe(before + SIDEBAR_WIDTH.default);
		expect(document.getAnimations()).toEqual([]);
		press('[');
		await Promise.resolve();
		expect(document.querySelector('aside')).not.toBeNull();
	});

	it("puts its toggle at the page header's left only while hidden", async () => {
		await mount();
		const header = () => document.querySelector('[data-slot="page-header"]')!;
		const toggle = () => header().querySelector('button[aria-label="Show sidebar"]');
		expect(toggle()).toBeNull();
		press('[');
		await vi.waitFor(() => expect(toggle()).not.toBeNull());
		(toggle() as HTMLButtonElement).click();
		await vi.waitFor(() => expect(toggle()).toBeNull());
	});

	it('goes on pointerdown and swallows the click that follows', async () => {
		const { navigate } = await mount();
		const inbox = rows()[0];
		const click = new MouseEvent('click', { bubbles: true, cancelable: true });
		inbox.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, button: 0 }));
		expect(navigate).toHaveBeenCalledWith('/acme/inbox');
		inbox.dispatchEvent(click);
		expect(click.defaultPrevented).toBe(true);
	});

	it('leaves a modified press to the browser (a new tab)', async () => {
		const { navigate } = await mount();
		const inbox = rows()[0];
		inbox.dispatchEvent(
			new PointerEvent('pointerdown', { bubbles: true, button: 0, metaKey: true })
		);
		expect(navigate).not.toHaveBeenCalled();
	});

	it('resizes from its edge between the bounds, and keeps the width when given a key', () => {
		const sidebar = new SidebarState({ key: 'test' });
		sidebar.resize(999);
		expect(sidebar.width).toBe(SIDEBAR_WIDTH.max);
		sidebar.resize(10);
		expect(sidebar.width).toBe(SIDEBAR_WIDTH.min);
		sidebar.toggle();
		const again = new SidebarState({ key: 'test' });
		expect([again.width, again.open]).toEqual([SIDEBAR_WIDTH.min, false]);
	});
});
