import type { Attachment } from 'svelte/attachments';

/**
 * The hover hint: a short text that follows the pointer, in place of the browser's `title`
 * (slow, unstyled, and pinned where the pointer first stopped). One `<HintLayer />` in the root
 * layout draws it for the whole page; elements ask for it with `{@attach hint(text)}`.
 *
 * It waits a moment before showing (longer on controls than on informational marks), so a
 * pointer crossing a table doesn't flash one per cell, then stays warm: moving straight onto
 * another hinted element shows its hint at once. Keyboard focus shows it under the element, and
 * touch never does. A text ending in two spaces and keys (`'Search  ⌘ K'`) draws them as keycaps.
 */

/** `below`: shown under the element (keyboard focus), not off the pointer. */
export const tip = $state<{
	text: string;
	x: number;
	y: number;
	below: boolean;
	owner: Element | null;
}>({
	text: '',
	x: 0,
	y: 0,
	below: false,
	owner: null
});

// Two speeds (Linear's): controls people use every day wait longer, so crossing the sidebar or
// a toolbar doesn't flash a hint per item; informational marks (a dot, a cut-off value, an info
// icon) answer quickly, since hovering one is a question.
const CONTROL_DELAY = 600;
/** How long an informational mark (and a hover card) waits before it shows. */
export const INFO_DELAY = 250;
const WARM = 400;
const CONTROL =
	'a, button, input, select, textarea, label, [role="button"], [role="tab"], [role="menuitem"], [role="switch"], [role="checkbox"], [role="separator"]';

/** Elements with a hint: the first attached is theirs (an icon button's own gives way to one
 * its caller attached). */
const hinted = new WeakSet<Element>();
let timer: ReturnType<typeof setTimeout> | undefined;
/** Whose hint the timer will show: only that element's going away cancels it. */
let pending: Element | null = null;
let cooled: ReturnType<typeof setTimeout> | undefined;
let warm = false;

function show(owner: Element, text: string, x: number, y: number, below = false) {
	tip.text = text;
	tip.x = x;
	tip.y = y;
	tip.below = below;
	tip.owner = owner;
}

/**
 * The hover timing hints and hover cards share: one waits at a time, and once one has shown, the
 * next opens at once for a moment (warm), so moving along a row of them doesn't wait each time.
 * `open` runs after `delay`, or now while warm, in place of any other waiting.
 */
export function waitToShow(owner: Element, delay: number, open: () => void) {
	clearTimeout(timer);
	if (warm) {
		pending = null;
		open();
		return;
	}
	pending = owner;
	timer = setTimeout(() => {
		pending = null;
		open();
	}, delay);
}

/** Stops the owner's wait, if it is the one waiting: another element's wait goes on. */
export function stopWaiting(owner: Element) {
	if (pending !== owner) return;
	clearTimeout(timer);
	pending = null;
}

/** A hint or card has just closed: the next one opens at once for a moment. */
export function cooling() {
	warm = true;
	clearTimeout(cooled);
	cooled = setTimeout(() => (warm = false), WARM);
}

/** Hides the owner's hint, if it is showing or waiting to. Another element's wait goes on: a
 * hinted node torn down elsewhere (a live list's row) must not cancel the hint being waited on. */
export function hide(owner: Element) {
	stopWaiting(owner);
	if (tip.owner !== owner) return;
	// A microtask later: an element being removed blurs, and may be torn down inside an update,
	// where state can't be written.
	queueMicrotask(() => {
		if (tip.owner !== owner) return;
		tip.owner = null;
		cooling();
	});
}

function pointerHint(node: Element, label: () => string, delay: number) {
	const enter = (e: PointerEvent) => {
		if (e.pointerType === 'touch') return;
		waitToShow(node, delay, () => show(node, label(), e.clientX, e.clientY));
	};
	const move = (e: PointerEvent) => {
		if (tip.owner === node) {
			tip.x = e.clientX;
			tip.y = e.clientY;
		} else if (e.pointerType !== 'touch' && !warm) {
			// Still waiting: the hint appears where the pointer has come to rest.
			waitToShow(node, delay, () => show(node, label(), e.clientX, e.clientY));
		}
	};
	return { enter, move };
}

/**
 * Hints for every `[data-cell-hint][aria-description]` inside the element, from one set of
 * listeners (a table's cells). The description is read on hover, so live cells stay current.
 */
export function cellHints(node: HTMLElement) {
	let owner: HTMLElement | null = null;
	let handlers: ReturnType<typeof pointerHint> | undefined;
	const leave = () => {
		if (owner) hide(owner);
		owner = null;
		handlers = undefined;
	};
	const move = (e: PointerEvent) => {
		const next =
			e.target instanceof Element
				? e.target.closest<HTMLElement>('[data-cell-hint][aria-description]')
				: null;
		if (next === owner) {
			handlers?.move(e);
			return;
		}
		leave();
		if (next) {
			owner = next;
			handlers = pointerHint(next, () => next.getAttribute('aria-description') ?? '', INFO_DELAY);
			handlers.enter(e);
		}
	};
	node.addEventListener('pointerover', move);
	node.addEventListener('pointermove', move);
	node.addEventListener('pointerleave', leave);
	node.addEventListener('pointerdown', leave);
	node.addEventListener('scroll', leave);
	return () => {
		node.removeEventListener('pointerover', move);
		node.removeEventListener('pointermove', move);
		node.removeEventListener('pointerleave', leave);
		node.removeEventListener('pointerdown', leave);
		node.removeEventListener('scroll', leave);
		leave();
	};
}

/** A hint's text as it is drawn and read. */
export interface HintParts {
	label: string;
	/** Keys drawn as keycaps: what follows two spaces on the first line (`'Search  ⌘ K'`). */
	keys: string;
	/** The lines under the first, when it has keys. */
	more: string;
}

/** Reads a hint's text: a first line ending in two spaces and short keys has them drawn apart. */
export function hintParts(text: string): HintParts {
	const [line, ...rest] = text.split('\n');
	const plain = { label: text, keys: '', more: '' };
	const at = line.lastIndexOf('  ');
	if (at < 0) return plain;
	const keys = line
		.slice(at + 2)
		.trim()
		.split(/\s+/);
	// Only short keys: a description with two spaces in it stays text.
	if (keys.length > 3 || keys.some((k) => k.length > 4)) return plain;
	return { label: line.slice(0, at), keys: keys.join(' '), more: rest.join('\n') };
}

/** A hover hint of `text`; none when it's empty. */
export function hint(text: string | null | undefined): Attachment<HTMLElement | SVGElement> {
	return (node) => {
		if (!text || hinted.has(node)) return;
		hinted.add(node);
		const label = text;
		const DELAY = node.matches(CONTROL) ? CONTROL_DELAY : INFO_DELAY;
		// Screen readers get the text too: as the element's name when it has none of its own (an
		// icon button), and as a description of what its name doesn't already say ("Close" names
		// the button; "Esc" describes it), so nothing is read twice.
		const parts = hintParts(text);
		const flat = (words: string) => words.replace(/\s+/g, ' ').trim().toLowerCase();
		const labelled = node.hasAttribute('aria-labelledby');
		const name = labelled ? '' : (node.getAttribute('aria-label') ?? node.textContent ?? '');
		const added: Record<string, string> = {};
		if (!labelled && !name.trim()) added['aria-label'] = parts.label;
		const said = flat(added['aria-label'] ?? name) === flat(parts.label);
		const description = said ? [parts.keys, parts.more].filter(Boolean).join(' ') : text;
		if (description) added['aria-description'] = description;
		for (const [attr, value] of Object.entries(added)) {
			if (node.hasAttribute(attr)) delete added[attr];
			else node.setAttribute(attr, value);
		}

		const { enter, move } = pointerHint(node, () => label, DELAY);
		const leave = () => hide(node);
		const focus = () => {
			if (!node.matches(':focus-visible')) return;
			const box = node.getBoundingClientRect();
			show(node, label, box.left, box.bottom + 6, true);
		};

		node.addEventListener('pointerenter', enter as EventListener);
		node.addEventListener('pointermove', move as EventListener);
		node.addEventListener('pointerleave', leave);
		node.addEventListener('pointerdown', leave);
		node.addEventListener('focus', focus);
		node.addEventListener('blur', leave);
		return () => {
			node.removeEventListener('pointerenter', enter as EventListener);
			node.removeEventListener('pointermove', move as EventListener);
			node.removeEventListener('pointerleave', leave);
			node.removeEventListener('pointerdown', leave);
			node.removeEventListener('focus', focus);
			node.removeEventListener('blur', leave);
			for (const [attr, value] of Object.entries(added))
				if (node.getAttribute(attr) === value) node.removeAttribute(attr);
			hinted.delete(node);
			hide(node);
		};
	};
}
