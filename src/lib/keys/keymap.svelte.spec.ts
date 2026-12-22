import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SvelteSet } from 'svelte/reactivity';
import { Keymap, SEQUENCE_MS, placeAt } from './keymap.svelte.js';

const key = (k: string, init: KeyboardEventInit = {}) =>
	new KeyboardEvent('keydown', { key: k, cancelable: true, ...init });

function keymap() {
	const navigate = vi.fn();
	const newRun = vi.fn();
	const map = new Keymap({
		navigate,
		places: [
			{ id: 'runs', label: 'Runs', href: '/runs', key: 'g r' },
			{ id: 'evals', label: 'Evals', href: '/evals', key: 'G E' },
			{ id: 'storage', label: 'Storage', href: '/storage' }
		],
		shortcuts: [
			{ id: 'new-run', label: 'New run', keys: 'N', group: 'Runs', run: newRun },
			{ id: 'rows', label: 'Next and previous row', keys: 'J  K', group: 'Lists' }
		]
	});
	return { map, navigate, newRun };
}

beforeEach(() => {
	vi.useFakeTimers();
});
afterEach(() => {
	vi.useRealTimers();
});

describe('Keymap', () => {
	it('runs a shortcut by its other keys too, listing only its own', () => {
		const zoom = vi.fn();
		const map = new Keymap({
			navigate: vi.fn(),
			shortcuts: [{ id: 'zoom-in', label: 'Zoom in', keys: '=', also: ['+'], run: zoom }]
		});
		expect(map.press(key('+'))).toBe(true);
		expect(map.press(key('='))).toBe(true);
		expect(zoom).toHaveBeenCalledTimes(2);
		expect(map.lookup('zoom-in')).toBe('=');
	});

	it('goes to a place by G then its key, through the navigate it was given', () => {
		const { map, navigate } = keymap();
		expect(map.press(key('g'))).toBe(true);
		const r = key('r');
		expect(map.press(r)).toBe(true);
		expect(r.defaultPrevented).toBe(true);
		expect(navigate).toHaveBeenCalledWith('/runs');
	});

	it('stops waiting for the second key after a while', () => {
		const { map, navigate } = keymap();
		map.press(key('g'));
		vi.advanceTimersByTime(SEQUENCE_MS + 1);
		map.press(key('e'));
		expect(navigate).not.toHaveBeenCalled();
	});

	it('takes the key after G even when nothing answers it', () => {
		const { map, newRun } = keymap();
		map.press(key('g'));
		expect(map.press(key('n'))).toBe(false);
		expect(newRun).not.toHaveBeenCalled();
		// Once let go, N is New run again.
		map.press(key('n'));
		expect(newRun).toHaveBeenCalledOnce();
	});

	it('lets a sequence go when its second key was taken by someone else', () => {
		const { map, newRun } = keymap();
		map.press(key('g'));
		const taken = key('r');
		taken.preventDefault();
		expect(map.press(taken)).toBe(false);
		map.press(key('n'));
		expect(newRun).toHaveBeenCalledOnce();
	});

	it('runs a shortcut by its keys, and only while its when holds', () => {
		const on = new SvelteSet<string>();
		const run = vi.fn();
		const { map } = keymap();
		map.register({
			shortcuts: [{ id: 'tag', label: 'Tag', keys: 'T', when: () => on.has('selected'), run }]
		});
		expect(map.press(key('t'))).toBe(false);
		on.add('selected');
		expect(map.press(key('t'))).toBe(true);
		expect(run).toHaveBeenCalledOnce();
	});

	it('leaves all but anywhere shortcuts when blocked', () => {
		const { map, newRun } = keymap();
		const palette = vi.fn();
		map.register({
			shortcuts: [{ id: 'palette', label: 'Palette', keys: '⌘ K', anywhere: true, run: palette }]
		});
		expect(map.press(key('n'), true)).toBe(false);
		expect(map.press(key('g'), true)).toBe(false);
		expect(map.press(key('k', { metaKey: true }), true)).toBe(true);
		expect(newRun).not.toHaveBeenCalled();
		expect(palette).toHaveBeenCalledOnce();
	});

	it("lets a page's shortcuts replace the app's while it is registered", () => {
		const { map, newRun } = keymap();
		const pageRun = vi.fn();
		const stop = map.register({
			shortcuts: [{ id: 'new-eval', label: 'New eval', keys: 'N', run: pageRun }]
		});
		map.press(key('n'));
		expect(pageRun).toHaveBeenCalledOnce();
		stop();
		map.press(key('n'));
		expect(newRun).toHaveBeenCalledOnce();
		expect(map.lookup('new-eval')).toBeUndefined();
	});

	it('keeps one entry per id, the latest', () => {
		const { map } = keymap();
		map.register({ places: [{ id: 'runs', label: 'All runs', href: '/all', key: 'g a' }] });
		expect(map.places.map((p) => p.label)).toEqual(['All runs', 'Evals', 'Storage']);
		expect(map.lookup('runs')).toBe('G A');
	});

	it('looks up the keys of a place or a shortcut, as drawn', () => {
		const { map } = keymap();
		expect(map.lookup('runs')).toBe('G R');
		expect(map.lookup('new-run')).toBe('N');
		expect(map.lookup('storage')).toBeUndefined();
		expect(map.lookup('nothing')).toBeUndefined();
	});

	it('lists the sheet: General, Go to, then the rest as registered', () => {
		const { map } = keymap();
		map.register({ shortcuts: [{ id: 'sheet', label: 'Keyboard shortcuts', keys: '?' }] });
		expect(map.groups()).toEqual([
			{ name: 'General', items: [{ id: 'sheet', label: 'Keyboard shortcuts', keys: '?' }] },
			{
				name: 'Go to',
				items: [
					{ id: 'runs', label: 'Runs', keys: 'G R' },
					{ id: 'evals', label: 'Evals', keys: 'G E' }
				]
			},
			{ name: 'Runs', items: [{ id: 'new-run', label: 'New run', keys: 'N' }] },
			{ name: 'Lists', items: [{ id: 'rows', label: 'Next and previous row', keys: 'J K' }] }
		]);
	});
});

describe('placeAt', () => {
	const place = (id: string, href: string) => ({ id, label: id, href });

	it('finds the longest place a path is in, a root place holding only itself', () => {
		const places = [place('home', '/'), place('runs', '/runs')];
		expect(placeAt(places, '/')?.id).toBe('home');
		expect(placeAt(places, '/runs/1')?.id).toBe('runs');
		expect(placeAt(places, '/projects/a')).toBeNull();
	});

	it('reads a hash router the same way', () => {
		const places = [place('home', '/console#/'), place('projects', '/console#/projects')];
		expect(placeAt(places, '/console#/')?.id).toBe('home');
		expect(placeAt(places, '/console#/projects/a')?.id).toBe('projects');
		expect(placeAt(places, '/console#/users/1')).toBeNull();
	});

	it('holds an exact place to itself, and a place its other paths', () => {
		const places = [
			{ ...place('runs', '/acme'), exact: true },
			{ ...place('fleet', '/fleet'), match: ['/nodes'] }
		];
		expect(placeAt(places, '/acme')?.id).toBe('runs');
		expect(placeAt(places, '/acme/bert/runs')).toBeNull();
		expect(placeAt(places, '/nodes/x')?.id).toBe('fleet');
		expect(placeAt(places, '/fleet/a')?.id).toBe('fleet');
	});
});

describe('action', () => {
	const button = () => {
		const b = document.createElement('button');
		document.body.append(b);
		return b;
	};

	it("names an icon button by the shortcut's label and describes it with its keys", () => {
		const { map } = keymap();
		const b = button();
		const stop = map.action('new-run')(b);
		expect(b.dataset.action).toBe('new-run');
		expect(b.getAttribute('aria-label')).toBe('New run');
		expect(b.getAttribute('aria-description')).toBe('N');
		if (typeof stop === 'function') stop();
		expect(b.dataset.action).toBeUndefined();
		b.remove();
	});

	it("reads a place's label and keys, and takes a label given in its stead", () => {
		const { map } = keymap();
		const place = button();
		map.action('runs')(place);
		expect(place.getAttribute('aria-label')).toBe('Runs');
		expect(place.getAttribute('aria-description')).toBe(map.lookup('runs'));
		const named = button();
		map.action('storage', 'Open storage')(named);
		expect(named.getAttribute('aria-label')).toBe('Open storage');
		expect(named.hasAttribute('aria-description')).toBe(false);
		place.remove();
		named.remove();
	});
});
