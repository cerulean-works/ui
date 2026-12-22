import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SvelteSet } from 'svelte/reactivity';
import { Keymap } from '../keys/keymap.svelte.js';
import {
	PaletteController,
	REST_MS,
	TOP_HIT,
	WRITE_KEYS,
	type PaletteOptions
} from './controller.svelte.js';
import type { CommandItem, Level } from './types.js';

// The test page may not have the window's focus; the palette reads it when its field blurs.
beforeEach(() => void vi.spyOn(document, 'hasFocus').mockReturnValue(true));
afterEach(() => vi.restoreAllMocks());

/** A key pressed in the palette's field; `caret` places the field's cursor. */
function press(
	palette: PaletteController,
	key: string,
	init: KeyboardEventInit & { caret?: number } = {}
) {
	const event = new KeyboardEvent('keydown', { key, cancelable: true, ...init });
	if (init.caret !== undefined) {
		const field = document.createElement('input');
		field.value = palette.query;
		field.setSelectionRange(init.caret, init.caret);
		Object.defineProperty(event, 'target', { value: field });
	}
	return palette.keydown(event);
}

const labels = (palette: PaletteController) => palette.rows.map((r) => r.item.label);
const names = (palette: PaletteController) => palette.sections.map((s) => s.name);
const active = (palette: PaletteController) => palette.activeRow?.item.label;
/** Lets the rests (80ms) pass and what was read land. */
const rest = () => vi.advanceTimersByTimeAsync(REST_MS + 1);

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

// ---- Flock's palette, as sources --------------------------------------------------------

/** Flock's answers for bert's runs, searched by name; swapped to stop answering. */
let answer: (query: string, signal: AbortSignal) => Promise<[string, string, string][]>;

function flock(options: PaletteOptions = {}) {
	const navigate = vi.fn();
	const palette = new PaletteController({ navigate, ...options });
	const runLevel = (id: string, label: string, job: string): Level => ({
		id: `run:${id}`,
		label,
		items: () => [
			{ id: 'charts', label: 'Charts', group: label, href: `/acme/bert/runs/${id}?tab=charts` },
			{ id: 'logs', label: 'Logs', group: label, href: `/acme/bert/runs/${id}?tab=logs` },
			{ id: 'files', label: 'Files', group: label, href: `/acme/bert/runs/${id}?tab=files` },
			...(job === 'eval'
				? [{ id: 'results', label: 'Results', group: label, href: `/acme/bert/runs/${id}` }]
				: [])
		]
	});
	const project: Level = {
		id: 'project:acme/bert',
		label: 'bert',
		searched: true,
		async load(query, signal) {
			const runs = await answer(query, signal);
			// As Flock: it searches the runs, and the groups are matched by name.
			const groups = 'seeds'.includes(query.toLowerCase()) ? ['Seeds'] : [];
			return [
				...groups.map((name) => ({
					id: '4',
					label: name,
					group: 'Groups',
					href: '/acme/bert/groups/4'
				})),
				...runs.map(([id, name, job]) => ({
					id,
					label: name,
					group: 'Runs',
					href: `/acme/bert/runs/${id}`,
					level: () => runLevel(id, name, job)
				}))
			];
		}
	};
	palette.source({
		id: 'places',
		items: () => [
			{ id: 'home', label: 'Home', group: 'Go to', href: '/acme' },
			{ id: 'evals', label: 'Evals', group: 'Go to', href: '/acme/evals' }
		]
	});
	palette.source({
		id: 'projects',
		items: () => [
			{ id: 'bert', label: 'bert', group: 'Projects', href: '/acme/bert', level: () => project },
			{ id: 'gpt', label: 'gpt-small', group: 'Projects', href: '/acme/gpt' }
		]
	});
	palette.show();
	return { palette, navigate };
}

beforeEach(() => {
	answer = async (query) =>
		(
			[
				['r1', 'lr-sweep-1', 'train'],
				['r2', 'lr-sweep-2', 'train']
			] as [string, string, string][]
		).filter(([, name]) => name.includes(query.toLowerCase()));
});

describe('the command menu', () => {
	it('shows a place opened before at once, while it is read again', async () => {
		const { palette } = flock();
		palette.query = 'bert';
		press(palette, 'Tab');
		await rest();
		expect(labels(palette)).toContain('lr-sweep-2');
		press(palette, 'Backspace');

		// Flock stops answering: bert's runs are still there, as kept.
		answer = () => new Promise(() => {});
		press(palette, 'Tab');
		expect(labels(palette)).toContain('lr-sweep-2');
		expect(palette.loading).toBe(false);
	});

	it('opens a project in place with Tab, goes back up with Backspace, and goes with Enter', async () => {
		const { palette, navigate } = flock();
		expect(palette.label).toBe('Search or jump to');

		palette.query = 'bert';
		// Filtered: the places listed ahead of the projects are gone, so bert is the row Tab opens.
		expect(labels(palette)).not.toContain('Home');
		expect(active(palette)).toBe('bert');
		press(palette, 'Tab');
		await rest();

		// Inside: a chip for the project, its groups, then its runs.
		expect(palette.stack.map((l) => l.label)).toEqual(['bert']);
		expect(names(palette)).toEqual(['Groups', 'Runs']);
		expect(labels(palette)).toEqual(['Seeds', 'lr-sweep-1', 'lr-sweep-2']);
		expect(palette.back).toEqual({ label: 'Back', keys: '⌫' });

		press(palette, 'Backspace');
		expect(palette.stack).toEqual([]);
		expect(active(palette)).toBe('bert');

		press(palette, 'Tab');
		await rest();
		expect(labels(palette)).toContain('lr-sweep-1');
		palette.query = 'lr-sweep-2';
		press(palette, 'Enter');
		expect(navigate).toHaveBeenLastCalledWith('/acme/bert/runs/r2');
		expect(palette.open).toBe(false);
	});

	it('opens a run in place with Tab, listing its pages', async () => {
		const { palette, navigate } = flock();
		palette.query = 'bert';
		press(palette, 'Tab');
		await rest();
		palette.query = 'lr-sweep-2';
		expect(labels(palette)).not.toContain('lr-sweep-1');
		press(palette, 'Tab');

		expect(palette.stack.at(-1)?.label).toBe('lr-sweep-2');
		expect(labels(palette)).toEqual(['Charts', 'Logs', 'Files']);
		// A training run has no Results.
		palette.query = 'logs';
		press(palette, 'Enter');
		expect(navigate).toHaveBeenLastCalledWith('/acme/bert/runs/r2?tab=logs');
	});
});

// ---- Levels -----------------------------------------------------------------------------

/** A palette with a few folders, each a level read by `load`. */
function folders(load: Level['load'] = vi.fn(async () => [] as CommandItem[])) {
	const palette = new PaletteController({ navigate: vi.fn() });
	const level = (name: string): Level => ({ id: `folder:${name}`, label: name, load });
	palette.source({
		id: 'folders',
		items: () =>
			['data', 'models', 'logs'].map((name) => ({
				id: name,
				label: name,
				group: 'Folders',
				href: `/files/${name}`,
				level: () => level(name)
			}))
	});
	palette.show();
	return { palette };
}

describe('levels', () => {
	it('goes in with → at the field end and back with ← at its start', () => {
		const { palette } = flock();
		palette.query = 'bert';
		expect(press(palette, 'ArrowRight', { caret: 2 })).toBe(false);
		expect(press(palette, 'ArrowRight', { caret: 4 })).toBe(true);
		expect(palette.level?.label).toBe('bert');
		palette.query = 'lr';
		expect(press(palette, 'ArrowLeft', { caret: 1 })).toBe(false);
		palette.query = '';
		expect(press(palette, 'ArrowLeft', { caret: 0 })).toBe(true);
		expect(palette.level).toBeNull();
	});

	it('puts the cursor back on the row left', () => {
		const { palette } = folders();
		press(palette, 'ArrowDown');
		expect(active(palette)).toBe('models');
		press(palette, 'Tab');
		expect(palette.level?.label).toBe('models');
		expect(palette.direction).toBe(1);
		press(palette, 'Backspace');
		expect(active(palette)).toBe('models');
		expect(palette.direction).toBe(-1);
	});

	it('opens again sliding in, however it was left', () => {
		const { palette } = folders();
		palette.show();
		press(palette, 'Tab');
		press(palette, 'Backspace');
		palette.close();
		palette.show();
		expect(palette.direction).toBe(1);
	});

	it('goes up on a fresh Backspace only, not one held to clear the search', () => {
		const { palette } = folders();
		press(palette, 'Tab');
		expect(press(palette, 'Backspace', { repeat: true })).toBe(false);
		expect(palette.level?.label).toBe('data');
		expect(press(palette, 'Backspace')).toBe(true);
		expect(palette.level).toBeNull();
	});

	it('aborts a load when its level is left', async () => {
		let signal: AbortSignal | undefined;
		const load = vi.fn((_q: string, s: AbortSignal) => {
			signal = s;
			return new Promise<CommandItem[]>((resolve) =>
				setTimeout(() => resolve([{ id: 'late', label: 'late', group: 'Files' }]), 500)
			);
		});
		const { palette } = folders(load);
		press(palette, 'Tab');
		expect(palette.loading).toBe(true);
		press(palette, 'Backspace');
		expect(signal?.aborted).toBe(true);
		await vi.advanceTimersByTimeAsync(600);
		expect(labels(palette)).not.toContain('late');
		expect(palette.loading).toBe(false);
	});

	it('reads the row the cursor rests on ahead, so Tab finds it there', async () => {
		const load = vi.fn(async () => [{ id: 'a', label: 'train.jsonl', group: 'Files' }]);
		const { palette } = folders(load);
		// Running the cursor down the list reads nothing.
		press(palette, 'ArrowDown');
		await vi.advanceTimersByTimeAsync(REST_MS / 2);
		press(palette, 'ArrowDown');
		await vi.advanceTimersByTimeAsync(REST_MS / 2);
		expect(load).not.toHaveBeenCalled();
		await rest();
		expect(load).toHaveBeenCalledOnce();

		press(palette, 'Tab');
		expect(labels(palette)).toEqual(['train.jsonl']);
		expect(palette.loading).toBe(false);
		// Shown at once, and read again behind.
		expect(load).toHaveBeenCalledTimes(2);
	});

	it('shows a level read before at once', async () => {
		const load = vi.fn(async () => [{ id: 'a', label: 'ckpt-100', group: 'Files' }]);
		const { palette } = folders(load);
		press(palette, 'Tab');
		expect(palette.loading).toBe(true);
		await rest();
		press(palette, 'Backspace');
		load.mockImplementation(() => new Promise(() => {}));
		press(palette, 'Tab');
		expect(labels(palette)).toEqual(['ckpt-100']);
		expect(palette.loading).toBe(false);
	});

	it('says so when a level cannot be read', async () => {
		const { palette } = folders(vi.fn(async () => Promise.reject(new Error('503'))));
		press(palette, 'Tab');
		await rest();
		expect(palette.failed).toBe(true);
		expect(palette.empty).toBe('Couldn’t load this');
	});

	it('sends a search typed into a searched level after a rest, narrowing meanwhile', async () => {
		const { palette } = flock();
		const spy = vi.fn(answer);
		answer = spy;
		palette.query = 'bert';
		press(palette, 'Tab');
		await rest();
		spy.mockClear();
		palette.query = 'l';
		palette.query = 'lr';
		palette.query = 'lr-sweep-2';
		// The last answer narrowed at once.
		expect(labels(palette)).toEqual(['lr-sweep-2']);
		expect(spy).not.toHaveBeenCalled();
		await rest();
		expect(spy).toHaveBeenCalledOnce();
		expect(spy.mock.calls[0][0]).toBe('lr-sweep-2');
	});

	it("keeps a searched level's answer to what's typed whole, matched on what isn't shown", async () => {
		const level: Level = {
			id: 'runs',
			label: 'Runs',
			searched: true,
			load: async (q) =>
				q ? [{ id: 'r7', label: 'lr-sweep-7', detail: 'alice', group: 'Runs', href: '/r7' }] : []
		};
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.show(level);
		await rest();
		palette.query = 'alice';
		await rest();
		expect(labels(palette)).toEqual(['lr-sweep-7']);
		// What's typed next narrows the old answer until its own lands.
		palette.query = 'alice b';
		expect(labels(palette)).toEqual([]);
	});

	it('starts the cursor on the row a level was found by', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'view',
			items: () => [
				{
					id: 'view',
					label: 'View',
					group: 'This page',
					keywords: ['table', 'charts'],
					level: () => ({
						id: 'view',
						label: 'View',
						items: () => [
							{ id: 't', label: 'Table', group: 'Views', run: () => {} },
							{ id: 'c', label: 'Charts', group: 'Views', run: () => {} }
						]
					})
				}
			]
		});
		palette.show();
		palette.query = 'charts';
		press(palette, 'Tab');
		expect(palette.query).toBe('');
		expect(active(palette)).toBe('Charts');
	});

	it('clears the search, then goes up, then closes on Escape', () => {
		const onclose = vi.fn();
		const { palette } = flock({ onclose });
		palette.query = 'bert';
		press(palette, 'Tab');
		palette.query = 'lr';
		press(palette, 'Escape');
		expect(palette.query).toBe('');
		expect(palette.level?.label).toBe('bert');
		press(palette, 'Escape');
		expect(palette.level).toBeNull();
		expect(palette.open).toBe(true);
		press(palette, 'Escape');
		expect(palette.open).toBe(false);
		expect(onclose).toHaveBeenCalledOnce();
	});

	it('closes from the level it was opened at', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.show({ id: 'sort', label: 'Sort', items: () => [] });
		expect(palette.stack.map((l) => l.label)).toEqual(['Sort']);
		expect(palette.escape()).toBe(false);
		press(palette, 'Escape');
		expect(palette.open).toBe(false);
	});
});

// ---- Rows -------------------------------------------------------------------------------

describe('rows', () => {
	const item = (id: string, group: string, more: Partial<CommandItem> = {}): CommandItem => ({
		id,
		label: id,
		group,
		run: () => {},
		...more
	});

	it('lifts the best match above sections that keep their order', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [
				item('bank-eval-v2', 'Runs'),
				item('mmlu', 'Runs'),
				item('bank', 'Datasets'),
				item('bank-2', 'Datasets')
			]
		});
		palette.show();
		expect(names(palette)).toEqual(['Runs', 'Datasets']);
		for (const q of ['b', 'ba', 'ban', 'bank']) {
			palette.query = q;
			// The top hit may empty its section; the others never swap.
			const shown = names(palette).filter((n) => n !== TOP_HIT);
			expect(shown).toEqual(['Runs', 'Datasets'].filter((n) => shown.includes(n)));
		}
		expect(names(palette)).toEqual([TOP_HIT, 'Runs', 'Datasets']);
		expect(labels(palette)).toEqual(['bank', 'bank-eval-v2', 'bank-2']);
		expect(active(palette)).toBe('bank');
		// Lifted, it keeps its own group: what an app's rowActions reads.
		expect(palette.activeRow?.item.group).not.toBe(TOP_HIT);
	});

	it('lifts no top hit when one section matches', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'a', items: () => [item('bank', 'Runs'), item('mmlu', 'Datasets')] });
		palette.show();
		palette.query = 'bank';
		expect(names(palette)).toEqual(['Runs']);
	});

	it('ranks a label match above a row found only by its keywords', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [
				item('Service settings', 'Settings', { keywords: ['burn rate alerts'] }),
				item('Credit Burn', 'Go to')
			]
		});
		palette.show();
		palette.query = 'burn';
		expect(active(palette)).toBe('Credit Burn');
	});

	it('shows a few rows per section until something is typed', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'runs',
			items: () => Array.from({ length: 20 }, (_, i) => item(`run-${i}`, 'Runs'))
		});
		palette.show();
		expect(palette.sections[0].rows).toHaveLength(8);
		expect(palette.sections[0].more).toBe(12);
		palette.query = 'run';
		expect(palette.sections[0].rows).toHaveLength(20);
	});

	it('lists Create rows last, and only while something is typed', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'tags',
			items: (q) => [
				item('baseline', 'Tags'),
				item('base-2', 'Tags'),
				...(q ? [item(`Create "${q}"`, 'Tags', { create: true })] : [])
			]
		});
		palette.show();
		expect(labels(palette)).toEqual(['baseline', 'base-2']);
		palette.query = 'base';
		expect(labels(palette).at(-1)).toBe('Create "base"');
		palette.query = 'zzz';
		expect(labels(palette)).toEqual(['Create "zzz"']);
		expect(palette.primary).toEqual({ label: 'Create', keys: '↵' });
	});

	it('puts the cursor on Create over a match only a typo away', () => {
		const open = vi.fn();
		const make = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'tags',
			items: (q) => [
				item('bank', 'Tags', { run: open }),
				item('create', 'Tags', { label: `Create ${q}`, create: true, run: make })
			]
		});
		palette.show();
		palette.query = 'ban';
		expect(active(palette)).toBe('bank');
		palette.query = 'bnak';
		expect(labels(palette)).toEqual(['bank', 'Create bnak']);
		expect(active(palette)).toBe('Create bnak');
		expect(palette.primary.label).toBe('Create');
		press(palette, 'Enter');
		expect(make).toHaveBeenCalledOnce();
		expect(open).not.toHaveBeenCalled();
	});

	it('caps each section, counting the rest', () => {
		const palette = new PaletteController({ navigate: vi.fn(), perSection: 3 });
		palette.source({
			id: 'runs',
			items: () => Array.from({ length: 10 }, (_, i) => item(`run-${i}`, 'Runs'))
		});
		palette.show();
		expect(palette.sections[0].rows).toHaveLength(3);
		expect(palette.sections[0].more).toBe(7);
		palette.query = 'run-7';
		expect(labels(palette)[0]).toBe('run-7');
	});

	it('steps the arrows over disabled rows, round the ends', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [item('a', 'G', { disabled: true }), item('b', 'G'), item('c', 'G')]
		});
		palette.show();
		expect(active(palette)).toBe('b');
		press(palette, 'ArrowDown');
		expect(active(palette)).toBe('c');
		press(palette, 'ArrowDown');
		expect(active(palette)).toBe('b');
		press(palette, 'ArrowUp');
		expect(active(palette)).toBe('c');
	});

	it('orders sources, lifts a boosted one, and drops one unregistered', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'go', items: () => [item('bank runs', 'Go to')] });
		const stop = palette.source({
			id: 'recent',
			order: -1,
			boost: 1.25,
			items: () => [item('bank-runs', 'Recent')]
		});
		palette.show();
		expect(names(palette)).toEqual(['Recent', 'Go to']);
		palette.query = 'bank runs';
		expect(names(palette)[0]).toBe(TOP_HIT);
		expect(labels(palette)[0]).toBe('bank-runs');
		stop();
		expect(names(palette)).toEqual(['Go to']);
	});

	it('opens a level on the value it holds now, as a picker opens', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		const choices = ['Light', 'Dark', 'System'].map((label) => ({
			id: label.toLowerCase(),
			label,
			group: 'Theme',
			checked: label === 'System'
		}));
		palette.source({
			id: 'a',
			items: () => [
				{
					...item('Change theme', 'Settings'),
					level: () => ({ id: 't', label: 'Theme', items: () => choices })
				}
			]
		});
		palette.show();
		expect(palette.enter()).toBe(true);
		expect(palette.activeRow?.item.label).toBe('System');
		// Found by its own name, not one of its rows': still on the current value.
		palette.up();
		palette.query = 'theme';
		expect(palette.enter()).toBe(true);
		expect(palette.activeRow?.item.label).toBe('System');
	});

	it('brings the cursor back to a Top hit row in its own group after its level', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		const opens = { level: () => ({ id: 'in', label: 'Inside', items: () => [] }) };
		palette.source({
			id: 'a',
			items: () => [
				{ ...item('alpha', 'Projects'), ...opens },
				{ ...item('sweep-17', 'Runs'), ...opens },
				item('sweep guide', 'Go to')
			]
		});
		palette.show();
		palette.query = 'sweep';
		expect(names(palette)[0]).toBe(TOP_HIT);
		expect(palette.enter()).toBe(true);
		palette.up();
		expect(palette.activeRow?.item.label).toBe('sweep-17');
		expect(palette.activeRow?.key).toBe(`Runs/${palette.activeRow?.item.id}`);
	});

	it("stands a page's source in for the app's with its id, until the page goes", () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'recent', items: () => [item('app-recent', 'Recent')] });
		palette.source({ id: 'other', items: () => [item('other', 'Other')] });
		const stop = palette.source({ id: 'recent', items: () => [item('page-recent', 'Recent')] });
		palette.show();
		expect(labels(palette)).toEqual(['page-recent', 'other']);
		stop();
		expect(labels(palette)).toEqual(['app-recent', 'other']);
	});

	it('searches elsewhere after a rest, and shows only what matches what is typed', async () => {
		const search = vi.fn(async (q: string) => [item(`${q}-node`, 'Nodes')]);
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'nodes', search });
		palette.show();
		palette.query = 'gpu';
		expect(palette.loading).toBe(true);
		await rest();
		expect(search).toHaveBeenCalledOnce();
		expect(labels(palette)).toEqual(['gpu-node']);
		// The old answer, narrowed while the next is on its way.
		palette.query = 'gpu-n';
		expect(labels(palette)).toEqual(['gpu-node']);
		palette.query = 'cpu';
		expect(labels(palette)).toEqual([]);
		palette.query = '';
		expect(labels(palette)).toEqual([]);
	});

	it("keeps a search's answer to what's typed whole, under the rows matched here", async () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'places', items: () => [item('alice-notes', 'Runs')] });
		palette.source({
			id: 'runs',
			search: async () => [item('lr-sweep-7', 'Runs', { detail: 'by alice' })]
		});
		palette.show();
		palette.query = 'alice';
		await rest();
		expect(labels(palette)).toEqual(['alice-notes', 'lr-sweep-7']);
		palette.query = 'alice n';
		expect(labels(palette)).toEqual(['alice-notes']);
	});

	it('removes the row in the cursor with ⌃ X, the cursor keeping its place', () => {
		const tags = new SvelteSet(['a', 'b', 'c']);
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'tags',
			items: () =>
				[...tags].map((t) =>
					item(t, 'Tags', { remove: () => tags.delete(t), removeLabel: 'Delete' })
				)
		});
		palette.show();
		press(palette, 'ArrowDown');
		expect(palette.secondary).toEqual({ label: 'Delete', keys: '⌃ X' });
		expect(press(palette, 'x', { ctrlKey: true })).toBe(true);
		expect(labels(palette)).toEqual(['a', 'c']);
		expect(active(palette)).toBe('c');
	});

	it('leaves ⌃ X to cut text selected in the field', () => {
		const remove = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'f', items: () => [item('status', 'Filters', { remove })] });
		palette.show();
		palette.query = 'status';
		const event = new KeyboardEvent('keydown', { key: 'x', ctrlKey: true, cancelable: true });
		const field = document.createElement('input');
		field.value = 'status';
		field.setSelectionRange(0, 6);
		Object.defineProperty(event, 'target', { value: field });
		expect(palette.keydown(event)).toBe(false);
		expect(remove).not.toHaveBeenCalled();
		expect(press(palette, 'x', { ctrlKey: true, caret: 6 })).toBe(true);
		expect(remove).toHaveBeenCalledOnce();
	});

	it('names what Enter and the other key do to the row', () => {
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [
				item('Light theme', 'Appearance'),
				{
					id: 'p',
					label: 'bert',
					group: 'Projects',
					href: '/b',
					level: () => ({ id: 'b', label: 'b' })
				}
			]
		});
		palette.show();
		expect(palette.primary).toEqual({ label: 'Run', keys: '↵' });
		expect(palette.secondary).toBeNull();
		press(palette, 'ArrowDown');
		expect(palette.primary).toEqual({ label: 'Open', keys: '↵' });
		expect(palette.secondary).toEqual({ label: 'Look inside', keys: 'Tab' });
	});

	it('runs a row that stays without closing', () => {
		const run = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [item('Clear filters', 'Filters', { run, stay: true })]
		});
		palette.show();
		press(palette, 'Enter');
		expect(run).toHaveBeenCalledOnce();
		expect(palette.open).toBe(true);
	});
});

// ---- Checklists and input levels --------------------------------------------------------

describe('checklists', () => {
	function states() {
		const on = new SvelteSet<string>(['running']);
		const level: Level = {
			id: 'state',
			label: 'State',
			checklist: true,
			items: () =>
				['running', 'finished', 'failed'].map((s) => ({
					id: s,
					label: s,
					group: 'State',
					checked: on.has(s),
					toggle: () => (on.has(s) ? on.delete(s) : on.add(s))
				}))
		};
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.show(level);
		return { palette, on };
	}

	it('ticks with Enter, Space and Tab, and stays open', () => {
		const { palette, on } = states();
		expect(palette.primary.label).toBe('Untick');
		press(palette, 'Enter');
		expect(on.has('running')).toBe(false);
		press(palette, 'ArrowDown');
		press(palette, ' ');
		press(palette, 'Tab');
		press(palette, 'Tab');
		expect(on.has('finished')).toBe(true);
		expect(palette.open).toBe(true);
		expect(palette.secondary).toEqual({ label: 'Done', keys: 'Esc' });
	});

	it('ticks the best match of a search, then holds the cursor on it', () => {
		const { palette, on } = states();
		palette.query = 'fail';
		press(palette, 'Enter');
		expect(on.has('failed')).toBe(true);
		expect(palette.query).toBe('');
		expect(active(palette)).toBe('failed');
	});

	it('ticks the row the cursor was moved to, over the best match', () => {
		const { palette, on } = states();
		palette.query = 'f';
		expect(active(palette)).toBe('finished');
		press(palette, 'ArrowDown');
		expect(palette.primary.label).toBe('Tick');
		press(palette, 'Enter');
		expect([...on]).toEqual(['running', 'failed']);
	});

	it('creates a new name that only a typo matches, unless the cursor moves onto the match', () => {
		const on = new SvelteSet<string>();
		const created: string[] = [];
		const level: Level = {
			id: 'tags',
			label: 'Tags',
			checklist: true,
			items: (q) => [
				{ id: 'bank', label: 'bank', group: 'Tags', toggle: () => on.add('bank') },
				{
					id: 'new',
					label: `Create ${q}`,
					group: 'Tags',
					create: true,
					toggle: () => created.push(q)
				}
			]
		};
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.show(level);
		palette.query = 'bnak';
		expect(palette.primary.label).toBe('Create');
		press(palette, 'Enter');
		expect(created).toEqual(['bnak']);
		palette.query = 'bnak';
		press(palette, 'ArrowUp');
		expect(active(palette)).toBe('bank');
		press(palette, 'Enter');
		expect([...on]).toEqual(['bank']);
		expect(created).toEqual(['bnak']);
	});

	it('takes Space as text while something is typed', () => {
		const { palette } = states();
		palette.query = 'fail';
		expect(press(palette, ' ')).toBe(false);
	});
});

describe('input levels', () => {
	it('flips the way with Tab and applies with Enter, going back up', () => {
		const apply = vi.fn((text: string) => text !== 'never');
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'f',
			items: () => [
				{
					id: 'created',
					label: 'Created',
					group: 'Filter',
					level: () => ({
						id: 'created',
						label: 'Created',
						input: { ops: ['after', 'before'], placeholder: 'A date: 3 days ago', apply }
					})
				}
			]
		});
		palette.show();
		press(palette, 'Tab');
		expect(palette.placeholder).toBe('A date: 3 days ago');
		// A value is typed, not searched: no "Nothing matches" under it.
		palette.query = '3 days';
		expect(palette.empty).toBeNull();
		palette.query = '';
		expect(palette.opLabel).toBe('after');
		expect(palette.secondary).toEqual({ label: 'Use before', keys: 'Tab' });
		press(palette, 'Tab');
		expect(palette.opLabel).toBe('before');

		palette.query = 'never';
		press(palette, 'Enter');
		expect(palette.level?.label).toBe('Created');
		palette.query = '3 days ago';
		press(palette, 'Enter');
		expect(apply).toHaveBeenLastCalledWith('3 days ago', 1);
		// Its only level: applied, the palette is done.
		expect(palette.open).toBe(false);
	});
});

// ---- Inline ------------------------------------------------------------------------------

describe('inline', () => {
	it('peeks on focus, shows in full on ↓, and folds on Escape', () => {
		const onclose = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn(), variant: 'inline', onclose });
		palette.source({
			id: 'a',
			items: () => [
				{ id: 'r', label: 'lr-sweep', group: 'Recent', href: '/r' },
				{ id: 'h', label: 'Home', group: 'Go to', href: '/' }
			]
		});
		expect(palette.visible).toBe(false);
		palette.peek();
		expect(palette.peeking).toBe(true);
		expect(names(palette)).toEqual(['Recent']);
		press(palette, 'ArrowDown');
		expect(names(palette)).toEqual(['Recent', 'Go to']);
		expect(active(palette)).toBe('lr-sweep');
		press(palette, 'Escape');
		expect(palette.visible).toBe(false);
		press(palette, 'Escape');
		expect(onclose).toHaveBeenCalledOnce();
	});

	it('acts on no row once the inline list has folded, whatever it last showed', () => {
		const navigate = vi.fn();
		const openInNewTab = vi.fn();
		const remove = vi.fn();
		const palette = new PaletteController({ navigate, variant: 'inline', openInNewTab });
		palette.source({
			id: 'a',
			items: () => [{ id: 'h', label: 'Home', group: 'Go to', href: '/', remove }]
		});
		palette.query = 'home';
		expect(palette.visible).toBe(true);
		palette.query = '';
		expect(palette.visible).toBe(false);
		expect(press(palette, 'Enter')).toBe(false);
		expect(press(palette, 'Enter', { shiftKey: true })).toBe(false);
		expect(press(palette, 'x', { ctrlKey: true })).toBe(false);
		expect(navigate).not.toHaveBeenCalled();
		expect(openInNewTab).not.toHaveBeenCalled();
		expect(remove).not.toHaveBeenCalled();
	});

	it('lets Tab go on to the page unless it opens a level', () => {
		const palette = new PaletteController({ navigate: vi.fn(), variant: 'inline' });
		palette.source({
			id: 'a',
			items: () => [
				{ id: 'h', label: 'Home', group: 'Go to', href: '/' },
				{ id: 'b', label: 'bert', group: 'Projects', level: () => ({ id: 'b', label: 'bert' }) }
			]
		});
		palette.peek();
		expect(press(palette, 'Tab')).toBe(false);
		palette.query = 'bert';
		expect(press(palette, 'Tab')).toBe(true);
		expect(palette.level?.label).toBe('bert');
	});

	it('opens nothing on Tab from a peek, and folds away whole when focus leaves', () => {
		const palette = new PaletteController({ navigate: vi.fn(), variant: 'inline' });
		const bert = () => ({ id: 'b', label: 'bert' });
		palette.source({
			id: 'a',
			items: () => [{ id: 'b', label: 'bert', group: 'Projects', level: bert }]
		});
		palette.peek();
		expect(press(palette, 'Tab')).toBe(false);
		expect(palette.level).toBeNull();

		palette.query = 'bert';
		press(palette, 'Tab');
		expect(palette.level?.label).toBe('bert');
		palette.fold();
		expect(palette.level).toBeNull();
		expect(palette.visible).toBe(false);
	});

	it('keeps its search when the field blurs because the window lost focus', () => {
		const palette = new PaletteController({ navigate: vi.fn(), variant: 'inline' });
		palette.source({
			id: 'a',
			items: () => [{ id: 'h', label: 'Home', group: 'Go to', href: '/' }]
		});
		palette.peek();
		palette.query = 'run-12';
		vi.mocked(document.hasFocus).mockReturnValue(false);
		palette.fold();
		expect(palette.query).toBe('run-12');
	});
});

// ---- Keys -------------------------------------------------------------------------------

describe('keys', () => {
	it('leaves every key to an IME while it composes', () => {
		const run = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({ id: 'a', items: () => [{ id: 'home', label: 'Home', group: 'Go to', run }] });
		palette.show();
		palette.query = 'ㄏ';
		for (const key of ['Enter', 'Escape', 'ArrowDown', 'Tab'])
			expect(press(palette, key, { isComposing: true })).toBe(false);
		expect(press(palette, 'Enter', { keyCode: 229 })).toBe(false);
		expect(run).not.toHaveBeenCalled();
		expect(palette.query).toBe('ㄏ');
		expect(palette.open).toBe(true);
	});

	it("lists the keymap's places under Go to, with their keys", () => {
		const navigate = vi.fn();
		const keymap = new Keymap({
			navigate,
			places: [{ id: 'runs', label: 'Runs', href: '/runs', key: 'g r', icon: 'activity' }],
			shortcuts: [{ id: 'new-run', label: 'New run', keys: 'n', run: () => {} }]
		});
		const palette = new PaletteController({ keymap });
		palette.source({
			id: 'actions',
			items: () => [{ id: 'new', label: 'New run', group: 'Actions', shortcut: 'new-run' }]
		});
		palette.show();
		expect(palette.rows.map((r) => [r.item.label, r.keys])).toEqual([
			['Runs', 'G R'],
			['New run', 'N']
		]);
		expect(palette.rows[0].item.icon).toBe('activity');
		press(palette, 'Enter');
		expect(navigate).toHaveBeenCalledWith('/runs');
	});
});

// ---- Writes and reading ahead -----------------------------------------------------------

describe('loose matches', () => {
	function rows(...labels: string[]) {
		const palette = new PaletteController();
		palette.source({
			id: 'rows',
			items: () => labels.map((label) => ({ id: label, label, group: 'Rows', run: vi.fn() }))
		});
		palette.show();
		return palette;
	}

	it('hides rows only scattered letters find while another spells out what is typed', () => {
		const palette = rows('Settings', 'Theme: system', 'pts-ablation');
		palette.query = 'pts';
		expect(labels(palette)).toEqual(['pts-ablation']);
		const evals = rows('Does synthetic tc help the w2 mix?', 'chinchilla scaling');
		evals.query = 'chin';
		expect(labels(evals)).toEqual(['chinchilla scaling']);
	});

	it('still finds by scattered letters or a typo when nothing is spelled out', () => {
		const palette = rows('Settings', 'Members');
		palette.query = 'stngs';
		expect(labels(palette)).toEqual(['Settings']);
		palette.query = 'membres';
		expect(labels(palette)).toEqual(['Members']);
	});
});

describe('write rows', () => {
	function ask() {
		const send = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'ask',
			items: (q) =>
				q
					? [{ id: 'ask', label: `Ask the operator: ${q}`, group: 'Ask', write: true, run: send }]
					: []
		});
		palette.source({
			id: 'sites',
			items: () => [{ id: 'gh', label: 'github-rust', group: 'Sites', href: '/sites/gh' }]
		});
		palette.show();
		return { palette, send };
	}

	it('never takes a write on Enter, even alone', () => {
		const { palette, send } = ask();
		palette.query = 'zzqx';
		expect(labels(palette)).toEqual(['Ask the operator: zzqx']);
		expect(palette.activeRow).toBeNull();
		press(palette, 'Enter');
		expect(send).not.toHaveBeenCalled();
		expect(palette.open).toBe(true);
	});

	it('runs a write with ⌘ ↵, and draws those keys', () => {
		const { palette, send } = ask();
		palette.query = 'zzqx';
		expect(palette.rows[0].keys).toBe(WRITE_KEYS);
		// The footer says so, not Open ↵, though the cursor is on no row.
		expect(palette.primary).toEqual({ label: 'Run', keys: WRITE_KEYS });
		press(palette, 'Enter', { metaKey: true });
		expect(send).toHaveBeenCalledOnce();
	});

	it('takes the site on Enter while the write sits beside it', () => {
		const { palette, send } = ask();
		palette.query = 'github-rust';
		expect(active(palette)).toBe('github-rust');
		expect(palette.primary.label).toBe('Open');
		press(palette, 'Enter');
		expect(send).not.toHaveBeenCalled();
	});

	it('takes the row in the cursor on ⌘ ↵, never a write further down', () => {
		const { palette, send } = ask();
		palette.query = 'github-rust';
		expect(active(palette)).toBe('github-rust');
		expect(press(palette, 'Enter', { metaKey: true })).toBe(true);
		expect(send).not.toHaveBeenCalled();
		expect(palette.open).toBe(false);
	});
});

describe('reading ahead', () => {
	it('preloads the place in the cursor once it rests', async () => {
		const preload = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn(), preload });
		palette.source({
			id: 'a',
			items: () => [{ id: 'burn', label: 'Credit Burn', group: 'Go to', href: '/burn' }]
		});
		palette.show();
		expect(preload).not.toHaveBeenCalled();
		await rest();
		expect(preload).toHaveBeenCalledWith('/burn');
	});

	it('reads ahead only its own places, and a failed read is no matter', async () => {
		const preload = vi.fn(() => Promise.reject(new Error('not this app')));
		const palette = new PaletteController({ navigate: vi.fn(), preload });
		palette.source({
			id: 'a',
			items: () => [{ id: 'gh', label: 'GitHub', group: 'Links', href: 'https://github.com/x' }]
		});
		palette.show();
		await rest();
		expect(preload).not.toHaveBeenCalled();
	});
});

describe('Escape in a checklist', () => {
	it('goes back one level when the checklist was opened from a row', () => {
		const level: Level = {
			id: 'state',
			label: 'State',
			checklist: true,
			items: () => [{ id: 'r', label: 'running', group: 'State', toggle: () => {} }]
		};
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [{ id: 'state', label: 'State', group: 'Filter', level: () => level }]
		});
		palette.show();
		press(palette, 'Tab');
		expect(palette.level?.id).toBe('state');
		press(palette, 'Escape');
		expect(palette.level).toBeNull();
		expect(palette.open).toBe(true);
		press(palette, 'Escape');
		expect(palette.open).toBe(false);
	});
});

describe("Breadcrumbs' bar, kept", () => {
	it('keeps the search to one group after a scope character, until Backspace drops it', () => {
		const { palette } = flock({ scopes: { '@': 'Projects', '>': 'Go to' } });
		palette.query = '@';
		expect(palette.scope).toBe('Projects');
		expect(palette.field).toBe('');
		expect(names(palette)).toEqual(['Projects']);
		palette.field = 'g';
		expect(palette.query).toBe('@g');
		expect(labels(palette)).toEqual(['gpt-small']);
		palette.field = '';
		expect(press(palette, 'Backspace')).toBe(true);
		expect(palette.scope).toBeNull();
		expect(names(palette)).toEqual(['Go to', 'Projects']);
		// A character no scope claims is searched as typed.
		palette.query = '#';
		expect(palette.scope).toBeNull();
	});

	it('opens a row in a new tab on ⇧ ↵, leaving this page', () => {
		const openInNewTab = vi.fn();
		const { palette, navigate } = flock({ openInNewTab });
		palette.query = 'evals';
		expect(press(palette, 'Enter', { shiftKey: true })).toBe(true);
		expect(openInNewTab).toHaveBeenCalledWith('/acme/evals');
		expect(navigate).not.toHaveBeenCalled();
		expect(palette.visible).toBe(false);
	});

	it("offers a row's actions on ⌘ K: Open, Open in a new tab, then its own and the app's", () => {
		const ask = vi.fn();
		const openInNewTab = vi.fn();
		const { palette, navigate } = flock({
			openInNewTab,
			rowActions: (item) => [{ id: 'ask', label: `Ask about ${item.label}`, group: '', run: ask }]
		});
		palette.query = 'evals';
		expect(palette.secondary).toEqual({ label: 'Actions', keys: '⌘ K' });
		const event = new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true });
		const stop = vi.spyOn(event, 'stopPropagation');
		expect(palette.keydown(event)).toBe(true);
		expect(stop).toHaveBeenCalled();
		expect(palette.level?.label).toBe('Evals');
		expect(labels(palette)).toEqual(['Open', 'Open in a new tab', 'Ask about Evals']);
		expect(active(palette)).toBe('Open');
		press(palette, 'ArrowDown');
		press(palette, 'Enter');
		expect(openInNewTab).toHaveBeenCalledWith('/acme/evals');
		expect(navigate).not.toHaveBeenCalled();
	});

	it('takes ⇧ ↵ as Enter on a row with no place to open', () => {
		const pause = vi.fn();
		const palette = new PaletteController({ navigate: vi.fn() });
		palette.source({
			id: 'a',
			items: () => [{ id: 'pause', label: 'Pause run', group: 'Actions', run: pause }]
		});
		palette.show();
		palette.query = 'pause';
		expect(press(palette, 'Enter', { shiftKey: true })).toBe(true);
		expect(pause).toHaveBeenCalledOnce();
	});

	it('leaves ⌘ K to close the palette inside a level, as its footer offers no actions there', () => {
		const { palette } = flock({ rowActions: () => [] });
		palette.query = 'evals';
		press(palette, 'k', { metaKey: true });
		expect(palette.level?.label).toBe('Evals');
		expect(press(palette, 'k', { metaKey: true })).toBe(false);
		expect(palette.level?.label).toBe('Evals');
	});

	it('shows a capped section whole on Show all, until it closes', () => {
		const { palette } = flock({ perSection: 1 });
		const goTo = palette.sections.find((s) => s.name === 'Go to')!;
		expect(goTo.more).toBeGreaterThan(0);
		palette.showAll('Go to');
		expect(palette.sections.find((s) => s.name === 'Go to')!.more).toBe(0);
		palette.close();
		palette.show();
		expect(palette.sections.find((s) => s.name === 'Go to')!.more).toBeGreaterThan(0);
	});
});
