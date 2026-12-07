import { afterEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import CommandPalette from '../palette/CommandPalette.svelte';
import { PaletteController } from '../palette/controller.svelte.js';
import Picker from '../picker/Picker.svelte';
import KeyboardLayer from './KeyboardLayer.svelte';
import { Keymap } from './keymap.svelte.js';

const press = (key: string, target: EventTarget = window, init: KeyboardEventInit = {}) =>
	target.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
	);

function layer() {
	const navigate = vi.fn();
	const onpalette = vi.fn();
	const onsheet = vi.fn();
	const newRun = vi.fn();
	const keymap = new Keymap({
		navigate,
		places: [{ id: 'runs', label: 'Runs', href: '/acme/runs', key: 'G R' }],
		shortcuts: [{ id: 'new-run', label: 'New run', keys: 'N', run: newRun }]
	});
	render(KeyboardLayer, { keymap, onpalette, onsheet });
	return { keymap, navigate, onpalette, onsheet, newRun };
}

afterEach(() => (document.body.innerHTML = ''));

describe('KeyboardLayer', () => {
	it('goes to a place with G then its key', () => {
		const { navigate } = layer();
		press('g');
		press('r');
		expect(navigate).toHaveBeenCalledWith('/acme/runs');
	});

	it('opens the palette with ⌘ K (Ctrl+K off a Mac), and the sheet with ?', () => {
		const { onpalette, onsheet } = layer();
		const mac = /Mac/.test(navigator.platform);
		press('k', window, mac ? { metaKey: true } : { ctrlKey: true });
		expect(onpalette).toHaveBeenCalledOnce();
		// On a Mac, Ctrl+K is the text fields' own (delete to the line's end).
		press('k', window, mac ? { ctrlKey: true } : { metaKey: true });
		expect(onpalette).toHaveBeenCalledOnce();
		press('?', window, { shiftKey: true });
		expect(onsheet).toHaveBeenCalledOnce();
	});

	it('lists its own keys in the keymap', () => {
		const { keymap } = layer();
		expect(keymap.lookup('palette')).toBe('⌘ K');
		expect(keymap.groups()[0].items.map((i) => i.label)).toEqual([
			'New run',
			'Search and run commands',
			'Keyboard shortcuts'
		]);
	});

	it('leaves keys typed into a field alone, but ⌘ K still answers', () => {
		const { navigate, newRun, onpalette } = layer();
		const input = document.createElement('input');
		document.body.append(input);
		press('n', input);
		press('g', input);
		press('r', input);
		expect(newRun).not.toHaveBeenCalled();
		expect(navigate).not.toHaveBeenCalled();
		press('k', input, /Mac/.test(navigator.platform) ? { metaKey: true } : { ctrlKey: true });
		expect(onpalette).toHaveBeenCalledOnce();
	});

	it('leaves keys alone while a dialog is open, and keys already taken', () => {
		const { newRun } = layer();
		const dialog = document.createElement('div');
		dialog.setAttribute('role', 'dialog');
		document.body.append(dialog);
		press('n');
		expect(newRun).not.toHaveBeenCalled();
		dialog.remove();

		const taken = new KeyboardEvent('keydown', { key: 'n', cancelable: true });
		taken.preventDefault();
		window.dispatchEvent(taken);
		expect(newRun).not.toHaveBeenCalled();
		press('n');
		expect(newRun).toHaveBeenCalledOnce();
	});

	it('answers beside an inline palette and an inline picker, their lists not being layers', () => {
		const { keymap, navigate } = layer();
		render(CommandPalette, { controller: new PaletteController({ keymap, variant: 'inline' }) });
		render(Picker, { value: [], items: [{ value: 'a', label: 'a' }], label: 'Cols', inline: true });
		press('g');
		press('r');
		expect(navigate).toHaveBeenCalledWith('/acme/runs');
	});
});
