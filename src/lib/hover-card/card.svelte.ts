import type { Snippet } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { INFO_DELAY, cooling, stopWaiting, tip, waitToShow } from '../hint/hint.svelte.js';

/**
 * The hover card: a small panel of detail under an element (a cost's breakdown, a person, a
 * run), where a hint's one line is not enough. One layer draws it for the whole page (mounted by
 * `HintLayer`); elements ask for it with `{@attach card(content)}`, and a table asks once for
 * all its cells with `{@attach cards(content)}`.
 *
 * It waits the informational delay (250 ms), then opens in one frame, with no fade or scale; it
 * shares the hint's warm moment, so moving along a column opens the next at once. The pointer
 * can cross into it (a short grace on leaving the element), Esc closes it, keyboard focus shows
 * it, and a tap, Enter or Space on a mark that is not itself a control opens the same content
 * in a popover, where touch and the keyboard reach it (WCAG 1.4.13).
 */

/** How long the card waits after the pointer leaves, for it to arrive in the card. */
export const CARD_GRACE = 120;

/** What `card` and `cards` are told. */
export interface CardOptions {
	/** A short summary screen readers hear as the element's description: `'$412, 3 parts'`. */
	summary?: string;
	/** Beside the element instead of under it: in a list, so the rows below stay in view. */
	side?: boolean;
}

/** The card shown now, or pinned open as a popover. */
export const shown = $state<{
	owner: HTMLElement | null;
	content: Snippet<[string]> | null;
	/** What the content is given: a table's cell's `data-card`, or `''`. */
	arg: string;
	/** Opened as a popover (a tap, Enter or Space): it stays until dismissed. */
	pinned: boolean;
	/** The pointer is in the card. */
	inside: boolean;
	/** Placed beside its element, not under it. */
	side: boolean;
}>({ owner: null, content: null, arg: '', pinned: false, inside: false, side: false });

let grace: ReturnType<typeof setTimeout> | undefined;
/** Focus coming back to an element from its closed card: not a reason to open it again. */
let returning: Element | null = null;

/** Puts focus back on an element whose card has closed, without opening the card again. */
export function refocus(owner: HTMLElement) {
	returning = owner;
	owner.focus({ preventScroll: true });
	returning = null;
}

function open(
	owner: HTMLElement,
	content: Snippet<[string]>,
	arg: string,
	side: boolean,
	pinned = false
) {
	clearTimeout(grace);
	// One layer at a time: the card takes over from a hint.
	tip.owner = null;
	shown.owner = owner;
	shown.content = content;
	shown.arg = arg;
	shown.pinned = pinned;
	shown.inside = false;
	shown.side = side;
}

/** Closes the owner's card (any card without an owner given), and stops its wait. */
export function closeCard(owner?: Element) {
	if (owner) stopWaiting(owner);
	clearTimeout(grace);
	if (!shown.owner || (owner && shown.owner !== owner)) return;
	shown.owner = null;
	shown.content = null;
	shown.pinned = false;
	shown.inside = false;
	cooling();
}

/** Closes the owner's card after the grace, unless the pointer arrives in it first. */
export function leaveCard(owner: Element) {
	stopWaiting(owner);
	if (shown.owner !== owner || shown.pinned) return;
	clearTimeout(grace);
	grace = setTimeout(() => {
		if (!shown.inside) closeCard(owner);
	}, CARD_GRACE);
}

/** The pointer arrived in the card, or left it. */
export function insideCard(inside: boolean) {
	shown.inside = inside;
	if (inside) clearTimeout(grace);
	else if (shown.owner) leaveCard(shown.owner);
}

/** Controls do their own thing on a tap and Enter: only a plain mark pins its card. */
const CONTROL = 'a[href], button, input, select, textarea, summary, [role="button"], [role="link"]';

/**
 * The listeners for one element with a card: `content` is read when it opens, so a live value
 * stays current.
 */
function listen(
	node: HTMLElement,
	content: () => Snippet<[string]>,
	arg: () => string,
	side = false
) {
	const show = (pinned = false) => open(node, content(), arg(), side, pinned);
	const enter = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		// Warm: straight on from another card or a pointer's hint still showing, it opens at once
		// (a focused control's hint stays up, and is no sign the pointer has been reading).
		if ((shown.owner && shown.owner !== node) || (tip.owner && !tip.below)) show();
		else waitToShow(node, INFO_DELAY, () => show());
	};
	const leave = () => leaveCard(node);
	const focus = () => {
		if (returning !== node && node.matches(':focus-visible')) show();
	};
	const blur = (e?: FocusEvent) => {
		// Focus going into the card (a click on its link) is no leaving: the grace handles that.
		const to = e?.relatedTarget;
		if (
			shown.pinned ||
			shown.inside ||
			(to instanceof Node &&
				to.isConnected &&
				!!to.parentElement?.closest('[data-slot="hover-card"]'))
		)
			return;
		// After the update that blurred it (a row taken away): writing state inside it throws.
		queueMicrotask(() => closeCard(node));
	};
	// The press's own kind: a click event in some browsers carries no pointerType.
	let pressedWith = '';
	const pin = () => show(true);
	// A control's press does its own thing (a link goes): its card goes. A mark's card stays.
	const tap = (e: PointerEvent) => {
		pressedWith = e.pointerType;
		if (node.matches(CONTROL)) closeCard(node);
	};
	const click = (e: MouseEvent) => {
		if (node.matches(CONTROL)) return;
		// A mouse click on a mark in an openable row opens the row, as it would without the card.
		if (((e as PointerEvent).pointerType || pressedWith) === 'mouse') {
			const row = node.closest('[data-keyrow]')?.querySelector<HTMLElement>('[data-row-open]');
			// The click as it came, ⌘ or ⇧ with it, so a new tab is still a new tab.
			if (row && !row.contains(node)) row.dispatchEvent(new MouseEvent('click', e));
			return;
		}
		// A tap on a plain mark: its card, as a popover (a click with a mouse already showed it).
		pin();
	};
	const key = (e: KeyboardEvent) => {
		if (node.matches(CONTROL) || (e.key !== 'Enter' && e.key !== ' ')) return;
		e.preventDefault();
		pin();
	};
	return { enter, leave, focus, blur, tap, click, key };
}

/** Gives the element its summary as a description, unless it has one; the cleanup takes it back. */
function describe(node: HTMLElement, summary: string | undefined) {
	if (!summary || node.hasAttribute('aria-description')) return () => {};
	node.setAttribute('aria-description', summary);
	return () =>
		node.getAttribute('aria-description') === summary && node.removeAttribute('aria-description');
}

/**
 * A hover card of `content` on the element. A plain mark (a figure, a name) is made focusable,
 * so the keyboard reaches it.
 *
 *   {#snippet cost()}<Breakdown parts={run.costs} total={run.cost} format={money} />{/snippet}
 *   <span {@attach card(cost, { summary: `${money(run.cost)}, by part` })}>{money(run.cost)}</span>
 */
export function card(
	content: Snippet<[string]>,
	options: CardOptions = {}
): Attachment<HTMLElement> {
	return (node) => {
		const madeFocusable = !node.matches(CONTROL) && !node.hasAttribute('tabindex');
		if (madeFocusable) node.setAttribute('tabindex', '0');
		const undescribe = describe(node, options.summary);
		node.setAttribute('aria-haspopup', 'dialog');
		const on = listen(
			node,
			() => content,
			() => '',
			options.side
		);
		node.addEventListener('pointerenter', on.enter);
		node.addEventListener('pointerleave', on.leave);
		node.addEventListener('pointerdown', on.tap);
		node.addEventListener('click', on.click);
		node.addEventListener('keydown', on.key);
		node.addEventListener('focus', on.focus);
		node.addEventListener('blur', on.blur);
		return () => {
			node.removeEventListener('pointerenter', on.enter);
			node.removeEventListener('pointerleave', on.leave);
			node.removeEventListener('pointerdown', on.tap);
			node.removeEventListener('click', on.click);
			node.removeEventListener('keydown', on.key);
			node.removeEventListener('focus', on.focus);
			node.removeEventListener('blur', on.blur);
			if (madeFocusable) node.removeAttribute('tabindex');
			node.removeAttribute('aria-haspopup');
			undescribe();
			closeCard(node);
		};
	};
}

/** What `cards` is told. */
export interface CardsOptions {
	/** Each cell's summary for screen readers, by its `data-card` value: `'$412, by part'`. */
	summary?: (key: string) => string;
	/** Under the cell instead of beside it. Beside is the default: the cells below stay in view
	 * and the pointer moves down the column without crossing the card. */
	below?: boolean;
}

/**
 * Hover cards for every `[data-card]` inside the element, from one set of listeners (a table's
 * cells): `content` is given the cell's `data-card` value. Never mount a card per cell. Cells
 * that are not controls are made focusable and given their summary, as rows come and go.
 *
 *   {#snippet cost(id: string)}<Breakdown parts={byId[id].costs} ... />{/snippet}
 *   <tbody {@attach cards(cost, { summary: (id) => `${money(byId[id].cost)}, by part` })}>
 *     <td><span data-card={run.id}>{money(run.cost)}</span></td>
 */
export function cards(
	content: Snippet<[string]>,
	options: CardsOptions = {}
): Attachment<HTMLElement> {
	return (node) => {
		// Marks the cells: focusable, with their summary. Only what this set, it changes again.
		const mark = () => {
			for (const cell of node.querySelectorAll<HTMLElement>('[data-card]')) {
				if (!cell.matches(CONTROL) && !cell.hasAttribute('tabindex')) {
					cell.setAttribute('tabindex', '0');
					cell.dataset.cardFocus = '';
				}
				const summary = options.summary?.(cell.dataset.card ?? '');
				const ours = cell.dataset.cardSummary !== undefined;
				if (summary && (ours || !cell.hasAttribute('aria-description'))) {
					cell.setAttribute('aria-description', summary);
					cell.dataset.cardSummary = '';
				}
			}
		};
		mark();
		const watch = new MutationObserver(mark);
		// characterData too: a live figure changed in place keeps its summary current.
		watch.observe(node, {
			childList: true,
			subtree: true,
			characterData: true,
			attributeFilter: ['data-card']
		});
		let owner: HTMLElement | null = null;
		let on: ReturnType<typeof listen> | undefined;
		const cellOf = (target: EventTarget | null) =>
			target instanceof Element ? target.closest<HTMLElement>('[data-card]') : null;
		const take = (cell: HTMLElement | null) => {
			if (cell === owner) return false;
			if (owner) on?.leave();
			owner = cell;
			on = cell
				? listen(
						cell,
						() => content,
						() => cell.dataset.card ?? '',
						!options.below
					)
				: undefined;
			return true;
		};
		const over = (e: PointerEvent) => {
			if (take(cellOf(e.target)) && on) on.enter(e);
		};
		const leave = () => take(null);
		const focusin = (e: FocusEvent) => {
			const cell = cellOf(e.target);
			if (cell !== e.target) return;
			take(cell);
			on?.focus();
		};
		const focusout = (e: FocusEvent) => {
			// The cell that lost focus, not whichever the pointer last took.
			if (cellOf(e.target) === e.target && owner === e.target) on?.blur(e);
		};
		const forCell = <E extends Event>(handle: (h: ReturnType<typeof listen>, e: E) => void) => {
			return (e: E) => {
				const cell = cellOf(e.target);
				if (!cell || cell !== e.target) return;
				take(cell);
				if (on) handle(on, e);
			};
		};
		const tap = forCell<PointerEvent>((h, e) => h.tap(e));
		const click = forCell<MouseEvent>((h, e) => h.click(e));
		const key = forCell<KeyboardEvent>((h, e) => h.key(e));
		node.addEventListener('pointerover', over);
		node.addEventListener('pointerleave', leave);
		node.addEventListener('pointerdown', tap);
		node.addEventListener('click', click);
		node.addEventListener('keydown', key);
		node.addEventListener('focusin', focusin);
		node.addEventListener('focusout', focusout);
		return () => {
			node.removeEventListener('pointerover', over);
			node.removeEventListener('pointerleave', leave);
			node.removeEventListener('pointerdown', tap);
			node.removeEventListener('click', click);
			node.removeEventListener('keydown', key);
			node.removeEventListener('focusin', focusin);
			node.removeEventListener('focusout', focusout);
			watch.disconnect();
			for (const cell of node.querySelectorAll<HTMLElement>('[data-card-focus]')) {
				cell.removeAttribute('tabindex');
				delete cell.dataset.cardFocus;
			}
			for (const cell of node.querySelectorAll<HTMLElement>('[data-card-summary]')) {
				cell.removeAttribute('aria-description');
				delete cell.dataset.cardSummary;
			}
			if (owner) closeCard(owner);
		};
	};
}
