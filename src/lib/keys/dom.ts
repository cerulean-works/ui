import type { Attachment } from 'svelte/attachments';
import type { Keymap, Shortcut } from './keymap.svelte.js';
import { matchesChord, parseKeys } from './chords.js';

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
	{ id: 'list-next', label: 'Next row, or J', keys: '↓', group: 'Lists' },
	{ id: 'list-previous', label: 'Previous row, or K', keys: '↑', group: 'Lists' },
	{ id: 'list-first', label: 'First row', keys: 'Home', group: 'Lists' },
	{ id: 'list-last', label: 'Last row', keys: 'End', group: 'Lists' },
	{ id: 'list-open', label: 'Open the row or expand it, or Enter', keys: '→', group: 'Lists' },
	{ id: 'list-back', label: 'Collapse the row, close or go back', keys: '←', group: 'Lists' },
	{ id: 'list-actions', label: 'Actions on the row', keys: '⌘ K', group: 'Lists' },
	{ id: 'list-select', label: 'Select the row', keys: 'X', group: 'Lists' },
	{ id: 'list-extend', label: 'Select rows as you go', keys: '⇧ ↑ ⇧ ↓', group: 'Lists' },
	{ id: 'list-escape', label: 'Close, else let go of the row', keys: 'Esc', group: 'Lists' }
];

/** What `listKeys` is told. */
export interface ListKeysOptions {
	/** Lists the keys in its `?` sheet while the list is shown. Needed for `actions`. */
	keymap?: Keymap;
	/**
	 * `/` searches the list: by default it focuses the page's `[data-list-search]` field (the
	 * view bar's), and without one `/` is not the list's.
	 */
	search?: () => void;
	/** Opens a row (Right, Enter). Default: clicks its `[data-row-open]` cover or first link. */
	open?: (row: HTMLElement) => void;
	/**
	 * Left and Esc on a row with nothing to collapse: closes what the list opened (the detail
	 * pane) or goes up a level. True when it did; Esc then keeps the cursor.
	 */
	back?: () => boolean;
	/** ⌘ K on the row in the cursor: its actions as a palette level (`palette.showActions`).
	 * Default: opens the row's own menu (`[data-row-menu]`, a DataTable's ⋯). */
	actions?: (row: HTMLElement) => void;
}

/** The page's one polite live region, saying the row the cursor lands on. */
function announce(row: HTMLElement) {
	let region = document.querySelector<HTMLElement>('[data-list-announcer]');
	if (!region) {
		region = document.createElement('div');
		region.dataset.listAnnouncer = '';
		region.setAttribute('aria-live', 'polite');
		// Visually hidden, read aloud: the `sr-only` rules, inline so no stylesheet is needed.
		region.style.cssText =
			'position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap';
		document.body.append(region);
	}
	// A short label the row offers for this (a table's `rowLabel`), else its name, else its text.
	const name = row.dataset.rowLabel ?? row.getAttribute('aria-label') ?? row.textContent ?? '';
	region.textContent = name.replace(/\s+/g, ' ').trim().slice(0, 120);
}

/** Controls that move with the arrows themselves: a list leaves the arrows to them. */
const USES_ARROWS = [
	'input',
	'textarea',
	'select',
	'[contenteditable="true"]',
	...[
		'tablist',
		'toolbar',
		'menu',
		'menubar',
		'radiogroup',
		'listbox',
		'grid',
		'tree',
		'slider',
		'spinbutton',
		'combobox'
	].map((role) => `[role="${role}"]`)
].join(', ');

/** Layers a row opens (its menu, a dialog): focus in them is still the row's. */
const LAYERS = '[role="menu"], [role="dialog"], [role="alertdialog"], [role="listbox"]';

/** Every list with keys on the page: one answers a key at a time. */
const lists = new Set<HTMLElement>();

/**
 * Whether `node` is the list a key goes to: the one focus is in, else the one with a cursor,
 * else the first on the page that shows (two lists never move together).
 */
function owner(node: HTMLElement): boolean {
	const shown = [...lists].filter((l) => l.getClientRects().length > 0);
	const focus = document.activeElement;
	const chosen =
		shown.find((l) => focus && l.contains(focus)) ??
		shown.find((l) => l.querySelector('[data-cursor]')) ??
		shown.sort((a, b) =>
			a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1
		)[0];
	return chosen === node;
}

/** A row's nesting depth, from its `aria-level` (a tree's rows); 1 when it has none. */
const depth = (row: HTMLElement) => Number(row.getAttribute('aria-level') ?? 1);

/**
 * The arrows move a cursor over a list's rows, those marked `data-keyrow` inside the element:
 * Up or Down start it (J and K too), Home and End jump, Right or Enter opens the row (its
 * `[data-row-open]` or first link; a collapsed row expands first), Left collapses the row or
 * goes back (`back`, else a tree row's parent), Esc closes (`back`) or lets go, X clicks its
 * checkbox, ⇧ and the arrows tick the rows they pass, ⌘ K opens its `actions`. The keys are the
 * list's only while focus is in it or nowhere: a focused button, a field, an open layer keep
 * theirs. The cursor stays on its row as rows come and go, carries `data-cursor` (for its
 * style, `data-cursor:bg-muted`) and is announced. The pointer takes over from the keys. `/`
 * searches the list; given the keymap, the keys are listed in `?` while the list is shown.
 *
 *   <ul {@attach listKeys({ keymap })}>
 *     {#each runs as run (run.id)}<li data-keyrow><a href={run.href}>{run.name}</a></li>{/each}
 *   </ul>
 */
export function listKeys(options: ListKeysOptions = {}): Attachment<HTMLElement> {
	return (node) => {
		const field = () => document.querySelector<HTMLElement>('[data-list-search]');
		const search = options.search ?? (field() ? () => field()?.focus() : undefined);
		// The row itself, not its place: rows added, removed or sorted under it don't move it.
		let cursor: HTMLElement | null = null;
		const rows = () => [...node.querySelectorAll<HTMLElement>('[data-keyrow]')];
		const live = () => (cursor && node.contains(cursor) ? cursor : null);
		// Focus in a region that scrolls apart from the list (a pane, a log): its arrows scroll it.
		const inScroller = (focus: Element) => {
			for (let el: Element | null = focus; el && !el.contains(node); el = el.parentElement) {
				const overflows = el.scrollHeight > el.clientHeight + 1;
				if (overflows && /auto|scroll/.test(getComputedStyle(el).overflowY)) return true;
			}
			return false;
		};
		// The keys are the list's with focus in it, or nowhere: the body, or a container around
		// the list that took focus from a click on nothing focusable (a split's content).
		const mine = (focus: Element | null) =>
			!focus ||
			focus === document.body ||
			node.contains(focus) ||
			(focus.contains(node) && focus.getAttribute('tabindex') === '-1');
		// ⌘ K's actions: the app's, else the row's own ⋯ menu (a DataTable's `menu`).
		const menuOf = (row: HTMLElement) => row.querySelector<HTMLElement>('[data-row-menu]');
		const actions = options.actions ?? ((row: HTMLElement) => menuOf(row)?.click());
		const hasActions = (row: HTMLElement | null) => !!row && (!!options.actions || !!menuOf(row));
		// Listed for `?` only: the keys are answered below, ⌘ K before the palette's own.
		const unlist = options.keymap?.register({
			shortcuts: LIST_SHORTCUTS.filter((s) => search || s.id !== 'list-search')
		});
		// ⌘ K on a row in the cursor is the row's: taken in capture, ahead of the palette's ⌘ K
		// whatever registered last, and only by the list that owns the keys.
		const actionKeys = parseKeys('⌘ K')[0];
		const onactions = (e: KeyboardEvent) => {
			const row = live();
			if (e.defaultPrevented || e.isComposing || inField(e.target) || layerOpen()) return;
			if (!matchesChord(e, actionKeys) || !hasActions(row) || !owner(node)) return;
			if (!mine(document.activeElement)) return;
			e.preventDefault();
			e.stopImmediatePropagation();
			actions(row!);
		};
		// Where the cursor was, so a row taken away (archived, from its menu) hands it on.
		let cursorAt = -1;
		const mark = (list: HTMLElement[]) => {
			cursorAt = cursor ? list.indexOf(cursor) : -1;
			for (const row of list) row.toggleAttribute('data-cursor', row === cursor);
			// Focus on another row's control follows the cursor, so the ring and the cursor agree.
			const focus = document.activeElement;
			if (cursor && focus && node.contains(focus) && !cursor.contains(focus)) {
				const row = focus.closest('[data-keyrow]');
				if (row)
					cursor
						.querySelector<HTMLElement>('[data-row-open], a[href]')
						?.focus({ preventScroll: true });
			}
			cursor?.scrollIntoView({ block: 'nearest' });
			if (cursor) announce(cursor);
		};
		// The row holding focus (tracked on focusin), for the arrows and for `gone`.
		let focusedRow: Element | null = null;
		let focusedAt = -1;
		const tick = (row: HTMLElement | null) => {
			const box = row?.querySelector<HTMLElement>('[role="checkbox"]');
			if (box && box.getAttribute('aria-checked') !== 'true') box.click();
		};
		const expander = (row: HTMLElement, open: boolean) =>
			row.querySelector<HTMLElement>(`[aria-expanded="${open}"]:not([aria-haspopup])`);
		const onkeydown = (e: KeyboardEvent) => {
			if (e.defaultPrevented || e.isComposing || typing(e) || layerOpen() || !owner(node)) return;
			if (e.key === '/' && search) {
				e.preventDefault();
				search();
				return;
			}
			const list = rows();
			if (!list.length) return;
			if (cursor && !list.includes(cursor)) cursor = null;
			// The keys on a control outside the list (a toolbar's button, a tab) are its own.
			const focus = document.activeElement;
			const ours = mine(focus);
			const key = e.key === 'j' ? 'ArrowDown' : e.key === 'k' ? 'ArrowUp' : e.key;
			const letter = key !== e.key;
			// Up, Down, Home and End are the list's too from a control that has no use for them
			// (a toolbar's plain button), not from one that moves with them (tabs, a menu, a field).
			const moving = ['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(key);
			const free = moving && !!focus && !focus.closest(USES_ARROWS) && !inScroller(focus);
			if (!ours && !letter && !free && e.key !== 'x') return;
			// No cursor (the pointer took over): the arrows start from the row holding focus.
			const held = list.find((row) => row === focusedRow) ?? null;
			const start = cursor ?? (held && held.contains(focus) ? held : null);
			const at = start ? list.indexOf(start) : -1;
			const move = (to: HTMLElement) => {
				e.preventDefault();
				cursor = to;
				// ⇧ and the arrows tick the rows passed over, as a shift-click does.
				if (e.shiftKey) {
					const [a, b] = [list.indexOf(start ?? to), list.indexOf(to)].sort((x, y) => x - y);
					for (const row of list.slice(a, b + 1)) tick(row);
				}
				mark(list);
			};
			if (key === 'ArrowDown') move(list[at < 0 ? 0 : Math.min(list.length - 1, at + 1)]);
			else if (key === 'ArrowUp') move(list[Math.max(0, at - 1)]);
			else if (key === 'Home') move(list[0]);
			else if (key === 'End') move(list[list.length - 1]);
			else if (!cursor) {
				// Without a cursor (the pointer took over), Esc and Left still go back.
				if ((key === 'Escape' || key === 'ArrowLeft') && options.back?.()) e.preventDefault();
				return;
			} else if (key === 'Enter' || key === 'ArrowRight') {
				e.preventDefault();
				const closed = key === 'ArrowRight' && expander(cursor, false);
				const child = list[at + 1];
				// An open group's Right goes to its first child, as a tree does.
				const into =
					key === 'ArrowRight' && expander(cursor, true) && child && depth(child) > depth(cursor);
				if (closed) closed.click();
				else if (into) move(child);
				else if (options.open) options.open(cursor);
				else cursor.querySelector<HTMLElement>('[data-row-open], a[href]')?.click();
			} else if (key === 'ArrowLeft') {
				e.preventDefault();
				const opened = expander(cursor, true);
				const parent = list
					.slice(0, at)
					.reverse()
					.find((row) => depth(row) < depth(cursor!));
				if (opened) opened.click();
				else if (options.back?.()) return;
				else if (parent) move(parent);
			} else if (key === 'x') {
				cursor.querySelector<HTMLElement>('[role="checkbox"]')?.click();
			} else if (key === 'Escape') {
				if (options.back?.()) return;
				cursor = null;
				mark(list);
			}
		};
		const onpointermove = () => {
			if (!cursor) return;
			cursor = null;
			mark(rows());
		};
		// The cursor's row gone: the row now in its place takes the cursor (or the last row).
		// A row taken away (archived, from its menu or ⌘ K): the row now in its place takes the
		// cursor, if the cursor or focus was on it. Many going at once (a search, a page) is a new
		// list: the cursor goes.
		let count = rows().length;
		const onfocusin = (e: FocusEvent) => {
			focusedRow = (e.target as Element).closest('[data-keyrow]');
			focusedAt = focusedRow ? rows().indexOf(focusedRow as HTMLElement) : -1;
		};
		// Focus gone on elsewhere: a row removed later (a poll) is no reason for a cursor. Focus
		// dropped to nothing (its row taken away under it) keeps the row in mind.
		const onfocusout = (e: FocusEvent) => {
			const to = e.relatedTarget as Element | null;
			// Into a layer the row opened (its ⋯ menu, a dialog): still the row's.
			if (to && !node.contains(to) && !to.closest(LAYERS)) focusedRow = null;
			// To nothing: the row taken away under it (kept: `gone` has run by the next task), or a
			// click on nothing focusable (let go).
			if (!to) setTimeout(() => focusedRow?.isConnected && (focusedRow = null));
		};
		const gone = new MutationObserver(() => {
			const list = rows();
			const one = list.length === count - 1;
			count = list.length;
			const lostCursor = !!cursor && !node.contains(cursor);
			const lostFocus = !!focusedRow && !focusedRow.isConnected;
			if (!lostCursor && !lostFocus) return;
			const at = lostCursor ? cursorAt : focusedAt;
			focusedRow = null;
			cursor = one ? (list[Math.min(at, list.length - 1)] ?? null) : null;
			mark(list);
		});
		node.addEventListener('focusin', onfocusin);
		node.addEventListener('focusout', onfocusout);
		gone.observe(node, { childList: true, subtree: true });
		lists.add(node);
		window.addEventListener('keydown', onkeydown);
		window.addEventListener('keydown', onactions, true);
		node.addEventListener('pointermove', onpointermove);
		return () => {
			gone.disconnect();
			node.removeEventListener('focusin', onfocusin);
			node.removeEventListener('focusout', onfocusout);
			lists.delete(node);
			window.removeEventListener('keydown', onkeydown);
			window.removeEventListener('keydown', onactions, true);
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

/** Controls the keys reach some other way: by Tab and arrows in their group, the list cursor. */
const KEYED = [
	'[data-action]',
	'[data-keys-exempt] *',
	'[data-row-open]',
	'[role="checkbox"]',
	'[role="switch"]',
	'[role="radio"]',
	'[role="tab"]',
	'[role="option"]',
	'[role="combobox"]',
	'[aria-haspopup]',
	':disabled',
	'[aria-disabled="true"]'
].join(', ');

/**
 * The buttons and menu items on the page with no registered action (`keymap.action(id)`, a
 * menu item's `action`): pointer-first, missing from ⌘ K. A check for development (the
 * `KeyboardLayer` logs them when `?` opens there); mark what the keys reach some other way
 * `data-keys-exempt`.
 */
export function unreachable(root: ParentNode = document): HTMLElement[] {
	return [
		...root.querySelectorAll<HTMLElement>('button, [role="button"], [role^="menuitem"]')
	].filter((el) => !el.matches(KEYED) && el.getClientRects().length > 0);
}
