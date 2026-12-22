import { afterEach, describe, expect, it, vi } from 'vitest';
import { inField, layerOpen, listKeys, typeInto, typing, unreachable } from './dom.js';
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
			'list-first',
			'list-last',
			'list-open',
			'list-back',
			'list-actions',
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

	it('starts the cursor with the arrows alone, at the first row either way', () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		press('ArrowDown');
		expect(cursor(ul)).toBe(0);
		press('ArrowDown');
		expect(cursor(ul)).toBe(1);
		press('Escape');
		press('ArrowUp');
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
	});

	it('jumps to the first and last rows with Home and End', () => {
		const ul = list(4);
		const stop = listKeys()(ul);
		press('End');
		expect(cursor(ul)).toBe(3);
		press('Home');
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
	});

	it('opens the row with Right, or expands it first when it is collapsed', () => {
		const ul = list(2);
		const opened = vi.fn((e: Event) => e.preventDefault());
		ul.querySelectorAll('a')[0].addEventListener('click', opened);
		const chevron = document.createElement('button');
		chevron.setAttribute('aria-expanded', 'false');
		chevron.addEventListener('click', () =>
			chevron.setAttribute(
				'aria-expanded',
				String(chevron.getAttribute('aria-expanded') !== 'true')
			)
		);
		ul.querySelector('li')!.append(chevron);
		const stop = listKeys()(ul);
		press('ArrowDown');
		press('ArrowRight');
		expect(chevron.getAttribute('aria-expanded')).toBe('true');
		expect(opened).not.toHaveBeenCalled();
		press('ArrowRight');
		expect(opened).toHaveBeenCalledOnce();
		press('ArrowLeft');
		expect(chevron.getAttribute('aria-expanded')).toBe('false');
		if (typeof stop === 'function') stop();
	});

	it('goes back with Left and Esc when given back, keeping the cursor', () => {
		const ul = list(2);
		let open = true;
		const back = vi.fn(() => {
			const was = open;
			open = false;
			return was;
		});
		const stop = listKeys({ back })(ul);
		press('ArrowDown');
		press('ArrowLeft');
		expect(back).toHaveBeenCalledOnce();
		expect(cursor(ul)).toBe(0);
		press('Escape');
		expect(cursor(ul)).toBe(-1);
		if (typeof stop === 'function') stop();
	});

	it('steps Left from a tree row to its parent', () => {
		const ul = list(3);
		const [, child, grandchild] = ul.querySelectorAll('li');
		child.setAttribute('aria-level', '2');
		grandchild.setAttribute('aria-level', '3');
		const stop = listKeys()(ul);
		press('End');
		press('ArrowLeft');
		expect(cursor(ul)).toBe(1);
		press('ArrowLeft');
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
	});

	it('opens with the given open, and says the row the cursor lands on', () => {
		const ul = list(2);
		ul.querySelectorAll('li')[1].setAttribute('aria-label', 'sweep-17');
		const open = vi.fn();
		const stop = listKeys({ open })(ul);
		press('ArrowDown');
		press('ArrowDown');
		expect(document.querySelector('[data-list-announcer]')?.textContent).toBe('sweep-17');
		press('Enter');
		expect(open).toHaveBeenCalledWith(ul.querySelectorAll('li')[1]);
		if (typeof stop === 'function') stop();
	});

	it("opens the row in the cursor its actions with ⌘ K, ahead of the palette's", () => {
		const ul = list(2);
		const keymap = new Keymap({ navigate: () => {} });
		const actions = vi.fn();
		const stop = listKeys({ keymap, actions })(ul);
		// Registered after the list, as a layout drawing its KeyboardLayer below the page does.
		const palette = vi.fn();
		keymap.register({
			shortcuts: [{ id: 'palette', label: 'P', keys: '⌘ K', anywhere: true, run: palette }]
		});
		const onkey = (e: KeyboardEvent) => keymap.press(e);
		window.addEventListener('keydown', onkey);
		const k = () =>
			window.dispatchEvent(
				new KeyboardEvent('keydown', { key: 'k', metaKey: true, cancelable: true })
			);
		k();
		expect(palette).toHaveBeenCalledOnce();
		press('ArrowDown');
		k();
		expect(actions).toHaveBeenCalledWith(ul.querySelector('li'));
		expect(palette).toHaveBeenCalledOnce();
		window.removeEventListener('keydown', onkey);
		if (typeof stop === 'function') stop();
	});

	it('takes Up and Down from a plain button, not from a control that moves with them', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const button = document.createElement('button');
		const tabs = document.createElement('div');
		tabs.setAttribute('role', 'tablist');
		const tab = document.createElement('button');
		tabs.append(tab);
		document.body.append(button, tabs);
		button.focus();
		press('ArrowDown', button);
		expect(cursor(ul)).toBe(0);
		tab.focus();
		press('ArrowDown', tab);
		expect(cursor(ul)).toBe(0);
		button.remove();
		tabs.remove();
		if (typeof stop === 'function') stop();
	});

	it('announces a row by its data-row-label, leaving its own name alone', () => {
		const ul = list(1);
		ul.querySelector('li')!.dataset.rowLabel = 'sweep-17';
		const stop = listKeys()(ul);
		press('ArrowDown');
		expect(document.querySelector('[data-list-announcer]')?.textContent).toBe('sweep-17');
		if (typeof stop === 'function') stop();
	});

	it('goes back on Esc with no cursor (the pointer took over)', () => {
		const ul = list(1);
		const back = vi.fn(() => true);
		const stop = listKeys({ back })(ul);
		press('Escape');
		expect(back).toHaveBeenCalledOnce();
		if (typeof stop === 'function') stop();
	});

	it('leaves the arrows to a focused region that scrolls', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const pane = document.createElement('div');
		pane.tabIndex = 0;
		pane.style.cssText = 'height: 40px; overflow-y: auto';
		pane.innerHTML = '<div style="height: 400px"></div>';
		document.body.append(pane);
		pane.focus();
		press('ArrowDown', pane);
		expect(cursor(ul)).toBe(-1);
		pane.remove();
		if (typeof stop === 'function') stop();
	});

	it('hands the cursor to the row in its place when its row is taken away', async () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		press('ArrowDown');
		press('ArrowDown');
		expect(cursor(ul)).toBe(1);
		ul.querySelectorAll('li')[1].remove();
		await new Promise((r) => setTimeout(r));
		expect(cursor(ul)).toBe(1);
		ul.querySelectorAll('li')[1].remove();
		await new Promise((r) => setTimeout(r));
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
	});

	it("gives the row in its place the cursor when the focused row's own menu takes it away", async () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		ul.querySelectorAll('a')[1].focus();
		ul.querySelectorAll('li')[1].remove();
		await new Promise((r) => setTimeout(r));
		expect(cursor(ul)).toBe(1);
		if (typeof stop === 'function') stop();
	});

	it("hands the cursor on when the focused row's own menu, focus in it, takes the row away", async () => {
		const ul = list(3);
		const stop = listKeys()(ul);
		const menu = document.createElement('div');
		menu.setAttribute('role', 'menu');
		const item = document.createElement('button');
		menu.append(item);
		document.body.append(menu);
		ul.querySelectorAll('a')[1].focus();
		item.focus();
		ul.querySelectorAll('li')[1].remove();
		menu.remove();
		await new Promise((r) => setTimeout(r));
		expect(cursor(ul)).toBe(1);
		if (typeof stop === 'function') stop();
	});

	it('lets the cursor go when many rows go at once (a search)', async () => {
		const ul = list(4);
		const stop = listKeys()(ul);
		press('ArrowDown');
		press('ArrowDown');
		for (const li of [...ul.querySelectorAll('li')].slice(1)) li.remove();
		await new Promise((r) => setTimeout(r));
		expect(cursor(ul)).toBe(-1);
		if (typeof stop === 'function') stop();
	});

	it('answers with focus on a container around it that a click focused', () => {
		const wrap = document.createElement('div');
		wrap.tabIndex = -1;
		const ul = list(2);
		wrap.append(ul);
		document.body.append(wrap);
		const stop = listKeys()(ul);
		wrap.focus();
		press('ArrowDown', wrap);
		expect(cursor(ul)).toBe(0);
		if (typeof stop === 'function') stop();
		wrap.remove();
	});

	it('moves only one of two lists: the first, or the one holding the cursor or focus', () => {
		const first = list(2);
		const second = list(2);
		const stops = [listKeys()(first), listKeys()(second)];
		press('ArrowDown');
		expect([cursor(first), cursor(second)]).toEqual([0, -1]);
		press('Escape');
		second.querySelector('a')!.focus();
		press('ArrowDown', document.activeElement!);
		// From the focused row, on to the next.
		expect([cursor(first), cursor(second)]).toEqual([-1, 1]);
		for (const stop of stops) if (typeof stop === 'function') stop();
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

	it('leaves Enter to a control focused outside the list, Down moving the cursor on', () => {
		const ul = list(2);
		const stop = listKeys()(ul);
		const open = vi.fn((e: Event) => e.preventDefault());
		ul.querySelector('a')!.addEventListener('click', open);
		const button = document.createElement('button');
		document.body.append(button);
		press('j');
		button.focus();
		expect(press('Enter', button)).toBe(true);
		expect(open).not.toHaveBeenCalled();
		// A plain button has no use for Down: it moves the list's cursor.
		press('ArrowDown', button);
		expect(cursor(ul)).toBe(1);
		press('ArrowUp', button);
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

describe('listKeys from a focused row', () => {
	it('starts the arrows from the row holding focus, not the top', () => {
		const ul = list(4);
		document.body.append(ul);
		const stop = listKeys()(ul);
		ul.querySelectorAll('button')[2].focus();
		press('ArrowDown');
		expect(cursor(ul)).toBe(3);
		if (typeof stop === 'function') stop();
		ul.remove();
	});
});

describe('listKeys with shift', () => {
	it('ticks every row passed over by ⇧ End', () => {
		const ul = list(4);
		const stop = listKeys()(ul);
		press('ArrowDown');
		press('End', window, { shiftKey: true });
		const ticked = [...ul.querySelectorAll('[role="checkbox"]')].map(
			(b) => b.getAttribute('aria-checked') === 'true'
		);
		expect(ticked).toEqual([true, true, true, true]);
		if (typeof stop === 'function') stop();
		ul.remove();
	});
});

describe('unreachable', () => {
	it('lists the shown buttons no key reaches', () => {
		const root = document.createElement('div');
		root.innerHTML = `
			<button id="plain">Export</button>
			<button data-action="new-run">New run</button>
			<button role="checkbox" aria-checked="false">Pick</button>
			<div data-keys-exempt><button>Zoom</button></div>
			<button hidden>Gone</button>`;
		document.body.append(root);
		expect(unreachable(root).map((el) => el.id)).toEqual(['plain']);
		root.remove();
	});
});
