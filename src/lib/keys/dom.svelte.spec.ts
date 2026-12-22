import { afterEach, describe, expect, it, vi } from 'vitest';
import { inField, layerOpen, listKeys, typeInto, typing } from './dom.js';
import { Keymap } from './keymap.svelte.js';

function list(n: number) {
	const ul = document.createElement('ul');
	for (let i = 0; i < n; i++) {
		const li = document.createElement('li');
		li.dataset.keyrow = '';
		const a = document.createElement('a');
		a.href = `#row-${i}`;
		const box = document.createElement('button');
		box.setAttribute('role', 'checkbox');
		box.setAttribute('aria-checked', 'false');
		box.addEventListener('click', () =>
			box.setAttribute('aria-checked', String(box.getAttribute('aria-checked') !== 'true'))
		);
		li.append(a, box);
		ul.append(li);
	}
	document.body.append(ul);
	return ul;
}

const press = (key: string, target: EventTarget = window, init: KeyboardEventInit = {}) =>
	target.dispatchEvent(
		new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init })
	);

const cursor = (ul: HTMLElement) =>
	[...ul.querySelectorAll('[data-keyrow]')].findIndex((r) => r.hasAttribute('data-cursor'));
const ticked = (ul: HTMLElement) =>
	[...ul.querySelectorAll('[role="checkbox"]')].map(
		(b) => b.getAttribute('aria-checked') === 'true'
	);

afterEach(() => (document.body.innerHTML = ''));

describe('listKeys', () => {
	it("lists its keys in the keymap's sheet while shown, / among them with a search field", () => {
		const keymap = new Keymap({ navigate: vi.fn() });
		const field = document.createElement('input');
		field.dataset.listSearch = '';
		document.body.append(field);
		const ul = list(2);
		const stop = listKeys({ keymap })(ul);
		const listed = () =>
			keymap
				.groups()
				.find((g) => g.name === 'Lists')
				?.items.map((i) => i.id);
		expect(listed()).toEqual([
			'list-search',
			'list-next',
			'list-previous',
			'list-open',
			'list-select',
			'list-extend',
			'list-escape'
		]);
		press('/');
		expect(document.activeElement).toBe(field);
		if (typeof stop === 'function') stop();
		expect(listed()).toBeUndefined();
	});

	it('leaves / alone without a search, and lists no search', () => {
		const keymap = new Keymap({ navigate: vi.fn() });
		const ul = list(2);
		const stop = listKeys({ keymap })(ul);
		const ids = keymap
			.groups()
			.find((g) => g.name === 'Lists')
			?.items.map((i) => i.id);
		expect(ids).not.toContain('list-search');
		const event = new KeyboardEvent('keydown', { key: '/', cancelable: true });
		window.dispatchEvent(event);
		expect(event.defaultPrevented).toBe(false);
		if (typeof stop === 'function') stop();
	});

	it('finds a search field drawn after the list, on the next /', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const field = document.createElement('input');
		field.dataset.listSearch = '';
		document.body.append(field);
		press('/');
		expect(document.activeElement).toBe(field);
		if (typeof stop === 'function') stop();
		field.remove();
	});

	it('moves a cursor with j and k, within the list', () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		press('j');
		expect(cursor(ul)).toBe(0);
		press('j');
		press('j');
		press('j');
		expect(cursor(ul)).toBe(2);
		press('k');
		expect(cursor(ul)).toBe(1);
		press('Escape');
		expect(cursor(ul)).toBe(-1);
		if (typeof stop === 'function') stop();
	});

	it('takes the arrows only once a row is picked', () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		press('ArrowDown');
		expect(cursor(ul)).toBe(-1);
		press('j');
		press('ArrowDown');
		expect(cursor(ul)).toBe(1);
		if (typeof stop === 'function') stop();
	});

	it('opens the row in the cursor with Enter', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const click = vi.fn((e: Event) => e.preventDefault());
		ul.querySelectorAll('a')[1].addEventListener('click', click);
		press('j');
		press('j');
		press('Enter');
		expect(click).toHaveBeenCalledOnce();
		if (typeof stop === 'function') stop();
	});

	it('opens a row through its [data-row-open] cover before any link', () => {
		const ul = list(1);
		const open = document.createElement('button');
		open.dataset.rowOpen = '';
		const click = vi.fn();
		open.addEventListener('click', click);
		ul.querySelector('li')!.prepend(open);
		const stop = listKeys()(ul);
		press('j');
		press('Enter');
		expect(click).toHaveBeenCalledOnce();
		if (typeof stop === 'function') stop();
	});

	it('ticks the row with x, and the rows passed with ⇧ and the arrows', () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		press('j');
		press('x');
		expect(ticked(ul)).toEqual([true, false, false]);
		press('ArrowDown', window, { shiftKey: true });
		press('ArrowDown', window, { shiftKey: true });
		expect(ticked(ul)).toEqual([true, true, true]);
		if (typeof stop === 'function') stop();
	});

	it('leaves Enter and the arrows to a control focused outside the list', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const open = vi.fn((e: Event) => e.preventDefault());
		ul.querySelector('a')!.addEventListener('click', open);
		const button = document.createElement('button');
		document.body.append(button);
		press('j');
		button.focus();
		expect(press('Enter', button)).toBe(true);
		expect(press('ArrowDown', button)).toBe(true);
		expect(open).not.toHaveBeenCalled();
		expect(cursor(ul)).toBe(0);
		// A row's own control is the list's.
		ul.querySelector<HTMLElement>('[role="checkbox"]')!.focus();
		press('Enter', document.activeElement!);
		expect(open).toHaveBeenCalledOnce();
		if (typeof stop === 'function') stop();
	});

	it('keeps the cursor on its row as rows are added above it, and lets go of one removed', () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		const opened: string[] = [];
		ul.addEventListener('click', (e) => {
			e.preventDefault();
			opened.push((e.target as HTMLAnchorElement).getAttribute('href')!);
		});
		press('j');
		press('j');
		ul.prepend(list(1).firstElementChild!);
		press('Enter');
		expect(opened).toEqual(['#row-1']);
		expect(cursor(ul)).toBe(2);
		ul.children[2].remove();
		press('Enter');
		expect(opened).toEqual(['#row-1']);
		press('j');
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
	});

	it('lets go when the pointer moves', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		press('j');
		ul.dispatchEvent(new PointerEvent('pointermove'));
		expect(cursor(ul)).toBe(-1);
		if (typeof stop === 'function') stop();
	});

	it('leaves keys typed into a field alone, and keys while a dialog is open', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const input = document.createElement('input');
		document.body.append(input);
		press('j', input);
		expect(cursor(ul)).toBe(-1);
		expect(typing(new KeyboardEvent('keydown', { key: 'k', metaKey: true }))).toBe(true);

		const dialog = document.createElement('div');
		dialog.setAttribute('role', 'dialog');
		document.body.append(dialog);
		expect(layerOpen()).toBe(true);
		press('j');
		expect(cursor(ul)).toBe(-1);
		// One closing has let go.
		dialog.dataset.state = 'closed';
		expect(layerOpen()).toBe(false);
		if (typeof stop === 'function') stop();
	});
});

describe('inField', () => {
	it('counts fields typed into, not checkboxes, buttons or sliders', () => {
		const make = (html: string) => {
			const box = document.createElement('div');
			box.innerHTML = html;
			return box.firstElementChild;
		};
		for (const field of ['<input>', '<input type="search">', '<textarea></textarea>'])
			expect(inField(make(field))).toBe(true);
		expect(inField(make('<div contenteditable><b></b></div>')!.firstElementChild)).toBe(true);
		for (const type of ['checkbox', 'radio', 'button', 'range', 'color'])
			expect(inField(make(`<input type="${type}">`))).toBe(false);
		expect(inField(make('<div contenteditable="false"></div>'))).toBe(false);
	});
});

describe('layerOpen', () => {
	it('counts a list box only while focus is in it or on its open trigger', () => {
		const listbox = document.createElement('div');
		listbox.setAttribute('role', 'listbox');
		const option = document.createElement('div');
		option.tabIndex = -1;
		listbox.append(option);
		const trigger = document.createElement('button');
		trigger.setAttribute('role', 'combobox');
		trigger.setAttribute('aria-expanded', 'false');
		document.body.append(listbox, trigger);
		expect(layerOpen()).toBe(false);
		option.focus();
		expect(layerOpen()).toBe(true);
		trigger.focus();
		expect(layerOpen()).toBe(false);
		trigger.setAttribute('aria-expanded', 'true');
		expect(layerOpen()).toBe(true);
	});
});

describe('typeInto', () => {
	it("sends what's typed on a menu's rows to its field", () => {
		const menu = document.createElement('div');
		menu.setAttribute('role', 'menu');
		const input = document.createElement('input');
		const row = document.createElement('div');
		row.tabIndex = 0;
		menu.append(input, row);
		document.body.append(menu);
		const stop = typeInto(input);
		const typed = vi.fn();
		input.addEventListener('input', typed);

		press('b', row);
		press('f', row);
		expect(input.value).toBe('bf');
		press('Backspace', row);
		expect(input.value).toBe('b');
		expect(typed).toHaveBeenCalledTimes(3);
		expect(document.activeElement).toBe(input);
		press('ArrowDown', row);
		expect(input.value).toBe('b');
		if (typeof stop === 'function') stop();
	});
});
