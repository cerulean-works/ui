import type { Component } from 'svelte';
import { toast as sonner } from 'svelte-sonner';
import { matchesChord, parseKeys } from '../keys/chords.js';
import { inField } from '../keys/dom.js';
import { UNDO_KEYS } from './action.js';
import UndoButton from './UndoButton.svelte';

/** What `toast.undo` is told. */
export interface UndoOptions {
	/** How long the toast, and its ⌘ Z, stay (default 8 seconds). */
	ms?: number;
	/** One muted line under the message. */
	description?: string;
}

/** How long an undo toast stays by default: long enough to read, notice and reach for ⌘ Z. */
export const UNDO_MS = 8000;

const UNDO_CHORD = parseKeys(UNDO_KEYS)[0];

/** The undos whose toasts are up, newest last: ⌘ Z takes the newest. */
const waiting: (() => void)[] = [];

function onkeydown(event: KeyboardEvent) {
	// In a field ⌘ Z is the field's own undo.
	if (event.defaultPrevented || event.isComposing || inField(event.target)) return;
	if (!matchesChord(event, UNDO_CHORD)) return;
	const newest = waiting.at(-1);
	if (!newest) return;
	event.preventDefault();
	newest();
}

function stopWaiting(run: () => void) {
	const at = waiting.indexOf(run);
	if (at >= 0) waiting.splice(at, 1);
	if (!waiting.length) window.removeEventListener('keydown', onkeydown, true);
}

/**
 * A done action, with a way back (Shneiderman 6, undo over "are you sure?"): a toast saying what
 * happened, its Undo button, and ⌘ Z bound while it is up (outside fields; the newest toast's
 * first). Undo runs `onUndo` once and closes the toast.
 *
 *   archive(run);
 *   toast.undo(`Archived ${run.name}`, () => unarchive(run));
 */
export function undo(
	message: string,
	onUndo: () => void,
	{ ms = UNDO_MS, description }: UndoOptions = {}
): string | number {
	let done = false;
	const run = () => {
		if (done) return;
		done = true;
		stopWaiting(run);
		sonner.dismiss(id);
		onUndo();
	};
	const id = sonner(message, {
		description,
		duration: ms,
		// sonner draws a component action as it is, with no props: this one carries `run`.
		action: ((internals: Parameters<typeof UndoButton>[0], props: object) =>
			UndoButton(internals, { ...props, onclick: run })) as unknown as Component,
		onDismiss: () => stopWaiting(run),
		onAutoClose: () => stopWaiting(run)
	});
	if (!waiting.length) window.addEventListener('keydown', onkeydown, true);
	waiting.push(run);
	return id;
}
