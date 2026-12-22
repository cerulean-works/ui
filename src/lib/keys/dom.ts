import type { Attachment } from 'svelte/attachments';
import type { Keymap, Shortcut } from './keymap.svelte.js';

/** Fields keys are typed into: not a checkbox, a radio, a button or a slider. */
const FIELDS = [
	'input:not([type="checkbox"], [type="radio"], [type="button"], [type="submit"], [type="reset"],' +
		' [type="range"], [type="color"], [type="file"], [type="image"])',
	'textarea',
	'select',
	'[contenteditable]:not([contenteditable="false"])'
].join(', ');

/** Whether the element is a field, or inside one: keys pressed there are text. */
export function inField(target: EventTarget | null): boolean {
	// A field in a layer that is closing (⌘ K animating out) keeps focus a moment: not a field.
	return (
		target instanceof Element &&
		!!target.closest(FIELDS) &&
		!target.closest('[data-state="closed"]')
	);
}

/** A key meant for a field, or one with a modifier: not a page's single-key shortcut. */
export function typing(event: KeyboardEvent): boolean {
	return event.metaKey || event.ctrlKey || event.altKey || inField(event.target);
}

/**
 * A layer has the keys: a dialog, alert dialog or menu is open, or focus is in a list box or on
 * the control whose list box is open (a select's trigger). A list box standing in the page (an
 * inline palette or picker) takes no keys while focus is elsewhere, and its field is a field.
 */
export function layerOpen(): boolean {
	// One closing (still animating out) has let go, with all inside it: a key pressed right after
	// closing ⌘ K counts.
	const overlays = document.querySelectorAll(
		'[role="dialog"], [role="alertdialog"], [role="menu"]'
	);
	if ([...overlays].some((el) => !el.closest('[data-state="closed"]'))) return true;
	const focus = document.activeElement;
	return !!focus?.closest('[role="listbox"], [role="combobox"][aria-expanded="true"]');
}

/** The list keys, as the `?` sheet lists them: `listKeys` lists them while its list is shown. */
export const LIST_SHORTCUTS: Shortcut[] = [
	{ id: 'list-search', label: 'Search the list', keys: '/', group: 'Lists' },
	{ id: 'list-next', label: 'Next row', keys: 'J', group: 'Lists' },
	{ id: 'list-previous', label: 'Previous row', keys: 'K', group: 'Lists' },
	{ id: 'list-open', label: 'Open the row', keys: '↵', group: 'Lists' },
	{ id: 'list-select', label: 'Select the row', keys: 'X', group: 'Lists' },
	{ id: 'list-extend', label: 'Select rows as you go', keys: '⇧ ↑ ⇧ ↓', group: 'Lists' },
	{ id: 'list-escape', label: 'Let go of the row', keys: 'Esc', group: 'Lists' }
];

/** What `listKeys` is told. */
export interface ListKeysOptions {
	/** Lists the keys in its `?` sheet while the list is shown. */
	keymap?: Keymap;
	/**
	 * `/` searches the list: by default it focuses the page's `[data-list-search]` field (the
	 * view bar's), and without one `/` is not the list's.
	 */
	search?: () => void;
}

/**
 * J and K (and the arrows, once a row is picked) move a cursor over a list's rows, those marked
 * `data-keyrow` inside the element; Enter opens the row (its `[data-row-open]` or first link),
 * X clicks its checkbox, ⇧ and the arrows tick the rows they pass, Esc lets go. Enter and the
 * arrows are the list's only while focus is in it or nowhere: a focused button keeps its Enter.
 * The cursor stays on its row as rows come and go. The row in the cursor carries `data-cursor`,
 * for its style (`data-cursor:bg-muted`). The pointer takes over from the keys. `/` searches
 * the list; given the keymap, the keys are listed in `?` while the list is shown.
 *
 *   <ul {@attach listKeys({ keymap })}>
 *     {#each runs as run (run.id)}<li data-keyrow><a href={run.href}>{run.name}</a></li>{/each}
 *   </ul>
 */
export function listKeys(options: ListKeysOptions = {}): Attachment<HTMLElement> {
	return (node) => {
		// The field is looked up on each `/`: a view bar may draw its search after the list.
		const field = () => document.querySelector<HTMLElement>('[data-list-search]');
		const search = options.search ?? (() => field()?.focus());
		const searches = () => !!options.search || !!field();
		const unlist = options.keymap?.register({
			shortcuts: LIST_SHORTCUTS.map((s) => (s.id === 'list-search' ? { ...s, when: searches } : s))
		});
		// The row itself, not its place: rows added, removed or sorted under it don't move it.
		let cursor: HTMLElement | null = null;
		const rows = () => [...node.querySelectorAll<HTMLElement>('[data-keyrow]')];
		const mark = (list: HTMLElement[]) => {
			for (const row of list) row.toggleAttribute('data-cursor', row === cursor);
			cursor?.scrollIntoView({ block: 'nearest' });
		};
		const tick = (row: HTMLElement | null) => {
			const box = row?.querySelector<HTMLElement>('[role="checkbox"]');
			if (box && box.getAttribute('aria-checked') !== 'true') box.click();
		};
		const onkeydown = (e: KeyboardEvent) => {
			if (e.defaultPrevented || typing(e) || layerOpen()) return;
			if (e.key === '/' && searches() && !e.metaKey && !e.ctrlKey && !e.altKey) {
				e.preventDefault();
				search();
				return;
			}
			const list = rows();
			if (!list.length) return;
			if (cursor && !list.includes(cursor)) cursor = null;
			// Enter and the arrows on a control outside the list (a toolbar's button, a tab) are its own.
			const focus = document.activeElement;
			const ours = !focus || focus === document.body || node.contains(focus);
			const down = e.key === 'j' || (!!cursor && ours && e.key === 'ArrowDown');
			const up = e.key === 'k' || (!!cursor && ours && e.key === 'ArrowUp');
			if (down || up) {
				e.preventDefault();
				const from = cursor;
				const at = cursor ? list.indexOf(cursor) + (down ? 1 : -1) : 0;
				cursor = list[Math.max(0, Math.min(list.length - 1, at))];
				// ⇧ and the arrows tick the rows passed over, as a shift-click does.
				if (e.shiftKey) for (const row of [from, cursor]) tick(row);
				mark(list);
			} else if (cursor && ours && e.key === 'Enter') {
				e.preventDefault();
				cursor.querySelector<HTMLElement>('[data-row-open], a[href]')?.click();
			} else if (cursor && e.key === 'x') {
				cursor.querySelector<HTMLElement>('[role="checkbox"]')?.click();
			} else if (cursor && e.key === 'Escape') {
				cursor = null;
				mark(list);
			}
		};
		const onpointermove = () => {
			if (!cursor) return;
			cursor = null;
			mark(rows());
		};
		window.addEventListener('keydown', onkeydown);
		node.addEventListener('pointermove', onpointermove);
		return () => {
			window.removeEventListener('keydown', onkeydown);
			node.removeEventListener('pointermove', onpointermove);
			unlist?.();
		};
	};
}

/**
 * A menu's search field takes what's typed wherever focus is in the menu: moving the pointer
 * over its rows moves focus onto them (as menus do), which would otherwise send the letters to
 * the menu's typeahead instead of the search. Backspace edits the field too.
 *
 *   <input bind:value={search} {@attach typeInto} />
 */
export const typeInto: Attachment<HTMLInputElement> = (input) => {
	const menu = input.closest<HTMLElement>('[role="menu"]');
	if (!menu) return;
	const onkeydown = (e: KeyboardEvent) => {
		if (e.target === input || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
		const printable = e.key.length === 1 && e.key !== ' ';
		if (!printable && !(e.key === 'Backspace' && input.value)) return;
		e.preventDefault();
		e.stopPropagation();
		input.focus();
		input.value = printable ? input.value + e.key : input.value.slice(0, -1);
		input.dispatchEvent(new Event('input', { bubbles: true }));
	};
	menu.addEventListener('keydown', onkeydown, true);
	return () => menu.removeEventListener('keydown', onkeydown, true);
};
