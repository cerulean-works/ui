import { beforeEach, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Keymap } from '../keys/keymap.svelte.js';
import { PaletteController, type PaletteOptions } from './controller.svelte.js';
import PaletteFixture from './PaletteFixture.spec.svelte';
import type { CommandItem, Level } from './types.js';
import '../../routes/layout.css';

/** Bert's runs as Flock answers them, searched by name; swapped to stop answering. */
let answer: (query: string) => Promise<[string, string][]>;

/** Flock's palette: its places, a project to look inside, its runs, and a run's pages. */
function flock(options: Partial<PaletteOptions> = {}) {
	const navigate = vi.fn();
	const keymap = new Keymap({
		navigate,
		places: [
			{ id: 'home', label: 'Home', href: '/acme', key: 'G H', icon: 'house' },
			{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R', icon: 'activity' }
		],
		shortcuts: [{ id: 'new-run', label: 'New run', keys: 'N', group: 'Runs', run: vi.fn() }]
	});
	const palette = new PaletteController({ keymap, ...options });
	const run = (id: string, name: string): Level => ({
		id: `run:${id}`,
		label: name,
		items: () =>
			['Charts', 'Logs', 'Files'].map((tab) => ({
				id: tab,
				label: tab,
				group: name,
				href: `/acme/bert/runs/${id}?tab=${tab.toLowerCase()}`
			}))
	});
	const bert: Level = {
		id: 'project:acme/bert',
		label: 'bert',
		searched: true,
		async load(query) {
			const runs = (await answer(query)).filter(([, name]) => name.includes(query));
			// As Flock: it searches the runs, and the groups are matched by name.
			const groups = 'seeds'.includes(query.toLowerCase()) ? ['Seeds'] : [];
			return [
				...groups.map((name) => ({ id: name, label: name, group: 'Groups', color: '#36f' })),
				...runs.map(([id, name]): CommandItem => ({
					id,
					label: name,
					group: 'Runs',
					href: `/acme/bert/runs/${id}`,
					level: () => run(id, name)
				}))
			];
		}
	};
	palette.source({
		id: 'actions',
		items: () => [
			{ id: 'new-run', label: 'New run', group: 'Actions', icon: 'plus', shortcut: 'new-run' },
			{
				id: 'theme',
				label: 'Change theme',
				group: 'Actions',
				icon: 'sun-moon',
				level: () => ({
					id: 'theme',
					label: 'Change theme',
					items: () => [
						{ id: 'light', label: 'Light', group: 'Theme', run: vi.fn() },
						{ id: 'dark', label: 'Dark', group: 'Theme', run: vi.fn() }
					]
				})
			}
		]
	});
	palette.source({
		id: 'projects',
		items: () => [
			{ id: 'bert', label: 'bert', group: 'Projects', href: '/acme/bert', level: () => bert }
		]
	});
	render(PaletteFixture, { keymap, palette });
	return { palette, navigate, keymap };
}

/** Opens the palette, ready for keys once its field has focus. */
async function show(palette: PaletteController) {
	palette.show();
	await expect.element(page.getByRole('combobox')).toHaveFocus();
}

const option = (name: RegExp | string) => page.getByRole('option', { name });
const chips = () => page.getByRole('list', { name: 'Levels' });

beforeEach(() => {
	answer = async () => [
		['r1', 'lr-sweep-1'],
		['r2', 'lr-sweep-2']
	];
});

describe('CommandPalette, as Flock uses it', () => {
	it('shows a place opened before at once, while it is read again', async () => {
		const { palette } = flock();
		await show(palette);
		await userEvent.keyboard('bert');
		await userEvent.keyboard('{Tab}');
		await expect.element(option(/lr-sweep-2/)).toBeVisible();
		await userEvent.keyboard('{Backspace}');

		// Flock stops answering: bert's runs are still there, as kept.
		answer = () => new Promise(() => {});
		await userEvent.keyboard('{Tab}');
		await expect.element(option(/lr-sweep-2/)).toBeVisible();
	});

	it('opens a project in place with Tab, goes back up with Backspace, and goes with Enter', async () => {
		const { palette, navigate } = flock();
		await show(palette);
		await expect.element(page.getByRole('combobox', { name: 'Search or jump to' })).toBeVisible();

		await userEvent.keyboard('bert');
		await expect.element(option(/bert/)).toBeVisible();
		// Filtered: the places listed ahead of the projects are gone, so bert is the row Tab opens.
		await expect.element(option(/^Home/)).not.toBeInTheDocument();
		await userEvent.keyboard('{Tab}');

		// Inside: a chip for the project, its groups, then its runs.
		await expect.element(chips()).toHaveTextContent('bert');
		await expect.element(option(/Seeds/)).toBeVisible();
		await expect.element(option(/lr-sweep-2/)).toBeVisible();
		await expect.element(page.getByText('Back')).toBeVisible();

		await userEvent.keyboard('{Backspace}');
		await expect.element(chips()).not.toBeInTheDocument();
		await expect.element(option(/^bert/)).toBeVisible();

		await userEvent.keyboard('{Tab}');
		await expect.element(option(/lr-sweep-1/)).toBeVisible();
		await userEvent.keyboard('lr-sweep-2{Enter}');
		expect(navigate).toHaveBeenLastCalledWith('/acme/bert/runs/r2');
	});

	it('opens a run in place with Tab, listing its pages', async () => {
		const { palette, navigate } = flock();
		await show(palette);
		await userEvent.keyboard('bert{Tab}');
		await expect.element(option(/lr-sweep-1/)).toBeVisible();
		await userEvent.keyboard('lr-sweep-2');
		await expect.element(option(/lr-sweep-1/)).not.toBeInTheDocument();
		await userEvent.keyboard('{Tab}');

		await expect.element(chips()).toHaveTextContent(/bert\s*lr-sweep-2/);
		await expect.element(option(/Charts/)).toBeVisible();
		await expect.element(option(/Files/)).toBeVisible();
		await userEvent.keyboard('logs{Enter}');
		expect(navigate).toHaveBeenLastCalledWith('/acme/bert/runs/r2?tab=logs');
	});
});

describe('CommandPalette, nesting', () => {
	it('goes into a level with Tab, and back with Backspace to the row it left', async () => {
		const { palette } = flock();
		await show(palette);
		const theme = option(/Change theme/);
		await theme.hover();
		await expect.element(theme).toHaveAttribute('aria-selected', 'true');
		await userEvent.keyboard('{Tab}');

		await expect.element(chips()).toHaveTextContent('Change theme');
		await expect
			.element(page.getByRole('combobox'))
			.toHaveAttribute('placeholder', 'Search Change theme…');
		await expect.element(option('Light')).toBeVisible();
		await expect.element(option('Dark')).toBeVisible();

		await userEvent.keyboard('{Backspace}');
		await expect.element(chips()).not.toBeInTheDocument();
		await expect.element(option(/Change theme/)).toHaveAttribute('aria-selected', 'true');
		await expect
			.element(page.getByRole('combobox'))
			.toHaveAttribute('aria-activedescendant', theme.element().id);
	});

	it('clears what is typed with Escape, then goes up, then closes', async () => {
		const { palette } = flock();
		await show(palette);
		await userEvent.keyboard('bert{Tab}');
		await expect.element(option(/lr-sweep-1/)).toBeVisible();
		await userEvent.keyboard('lr');
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('combobox')).toHaveValue('');
		await expect.element(chips()).toBeVisible();
		await userEvent.keyboard('{Escape}');
		await expect.element(chips()).not.toBeInTheDocument();
		await userEvent.keyboard('{Escape}');
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
		expect(palette.open).toBe(false);
	});
});

describe('CommandPalette, for a screen reader', () => {
	it('says how many rows match, or that none do, outside the list box', async () => {
		const { palette } = flock();
		await show(palette);
		await userEvent.keyboard('run');
		await expect.element(page.getByRole('status')).toHaveTextContent(/^\d+ found$/);
		await userEvent.keyboard('zzz');
		await expect.element(page.getByRole('status')).toHaveTextContent('Nothing matches');
		await expect.element(page.getByRole('status')).toBeVisible();
		expect(page.getByRole('listbox').element().textContent?.trim()).toBe('');
	});
});

describe('CommandPalette, motion', () => {
	it('is as tall as its rows, and eases to each new height as typing narrows it', async () => {
		const { palette } = flock();
		await show(palette);
		const scroller = page.getByRole('listbox').element().closest<HTMLElement>('.overflow-y-auto')!;
		const list = page.getByRole('listbox').element() as HTMLElement;
		// Its layout height: the dialog's fade scales the box while it opens.
		const height = () => scroller.offsetHeight;
		// Opened at its rows' height, with no grow-in.
		await expect.poll(height).toBe(list.offsetHeight + 12);
		const full = height();
		expect(getComputedStyle(scroller).transitionDuration).toBe('0.12s');
		await userEvent.keyboard('zzqx');
		// The rows go in the key's frame; the box follows them down.
		expect(palette.rows.length).toBe(0);
		await expect.poll(height).toBeLessThan(full);
	});
});

describe('CommandPalette, keys', () => {
	it('opens with ⌘ K, through the keyboard layer', async () => {
		flock();
		await userEvent.keyboard(
			/Mac/.test(navigator.platform) ? '{Meta>}k{/Meta}' : '{Control>}k{/Control}'
		);
		await expect.element(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
		await expect.element(page.getByRole('combobox')).toHaveFocus();
	});

	it("draws a row's shortcut from the keymap", async () => {
		const { palette } = flock();
		await show(palette);
		await expect.element(option(/New run/).getByText('N', { exact: true })).toBeVisible();
		await expect.element(option(/^Runs/).getByText('R', { exact: true })).toBeVisible();
	});

	it('goes to a place through the navigate the keymap was given', async () => {
		const { palette, navigate } = flock();
		await show(palette);
		await option(/^Runs/).click();
		expect(navigate).toHaveBeenCalledWith('/acme/runs');
		await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
	});

	it('opens the sheet with ?, listing the registered shortcuts', async () => {
		flock();
		await userEvent.keyboard('?');
		const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
		await expect.element(sheet).toBeVisible();
		await expect.element(sheet.getByText('New run')).toBeVisible();
		await expect.element(sheet.getByText('Search and run commands')).toBeVisible();
		await expect.element(sheet.getByText('Runs', { exact: true }).first()).toBeVisible();
	});

	it('shows no filter on a sheet read at a glance', async () => {
		flock();
		await userEvent.keyboard('?');
		const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
		await expect.element(sheet.getByText('New run')).toBeVisible();
		expect(sheet.getByRole('textbox', { name: 'Filter shortcuts' }).query()).toBeNull();
		// Focus on the sheet, not its Close button: no ring and no hint greet the opening.
		await expect.element(sheet).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.element(sheet).not.toBeInTheDocument();
	});

	it('filters a long sheet as you type in it', async () => {
		const { keymap } = flock();
		keymap.register({
			shortcuts: Array.from({ length: 12 }, (_, i) => ({
				id: `extra-${i}`,
				label: `Extra ${i}`,
				keys: `G ${i}`,
				run: vi.fn()
			}))
		});
		await userEvent.keyboard('?');
		const sheet = page.getByRole('dialog', { name: 'Keyboard shortcuts' });
		await expect.element(sheet.getByRole('textbox', { name: 'Filter shortcuts' })).toHaveFocus();
		await userEvent.keyboard('new');
		await expect.element(sheet.getByText('New run')).toBeVisible();
		await expect.element(sheet.getByText('Search and run commands')).not.toBeInTheDocument();
		await userEvent.keyboard('zzqx');
		await expect.element(sheet.getByText('No shortcut matches')).toBeVisible();
	});
});

describe("CommandPalette, Breadcrumbs' bar kept", () => {
	const meta = /Mac/.test(navigator.platform) ? 'Meta' : 'Control';

	it("opens a row's actions on ⌘ K where the app gives them, staying open", async () => {
		const { palette } = flock({ rowActions: () => [] });
		await show(palette);
		await userEvent.keyboard('bert');
		await expect.element(option(/bert/)).toBeVisible();
		await userEvent.keyboard(`{${meta}>}k{/${meta}}`);
		await expect.element(page.getByRole('dialog', { name: 'Command palette' })).toBeVisible();
		await expect.element(option('Open in a new tab')).toBeVisible();
		await expect.element(chips()).toHaveTextContent('bert');
	});

	it('shows a capped section whole from Show all', async () => {
		const { palette } = flock({ idlePerSection: 1 });
		await show(palette);
		const before = palette.sections.find((s) => s.more > 0)!;
		expect(before).toBeDefined();
		await page
			.getByRole('button', { name: /^Show all/ })
			.first()
			.click();
		await expect.poll(() => palette.sections.find((s) => s.name === before.name)?.more).toBe(0);
		await expect.element(page.getByRole('combobox')).toHaveFocus();
	});

	it('closes on ⌘ K where the app gives no row actions', async () => {
		const { palette } = flock();
		await show(palette);
		await userEvent.keyboard(`{${meta}>}k{/${meta}}`);
		await expect
			.element(page.getByRole('dialog', { name: 'Command palette' }))
			.not.toBeInTheDocument();
	});

	it('shows the search spinner only for a search still out after 300ms', async () => {
		const keymap = new Keymap({ navigate: vi.fn() });
		const palette = new PaletteController({ keymap });
		let wait = 60;
		// A row that matches every search, so the list is never empty (an empty one shows its
		// sketch, not the spinner).
		palette.source({
			id: 'always',
			items: () => [{ id: 'q', label: 'quick slow', group: 'Here' }]
		});
		palette.source({
			id: 'remote',
			search: (q) =>
				new Promise<CommandItem[]>((r) =>
					setTimeout(() => r([{ id: q, label: q, group: 'Found' }]), wait)
				)
		});
		render(PaletteFixture, { keymap, palette });
		palette.show();
		const spinner = () => document.querySelector('[role="dialog"] .animate-spin');
		let seen = false;
		const watch = setInterval(() => (seen ||= !!spinner()), 10);
		palette.query = 'quick';
		await new Promise((r) => setTimeout(r, 400));
		expect(seen).toBe(false);
		wait = 900;
		palette.query = 'slow';
		await vi.waitFor(() => expect(spinner()).not.toBeNull(), { timeout: 800 });
		clearInterval(watch);
	});
});
