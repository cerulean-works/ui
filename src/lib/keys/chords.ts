/**
 * Key strings, the one notation for keys in Cerulean: written as they are drawn (`'⌘ K'`,
 * `'G R'`, `'⇧ S'`, `'?'`), parsed here to match a key press. Space-separated tokens; the
 * modifiers `⌘` (⌘ on a Mac, Ctrl elsewhere), `⌃` (Ctrl only), `⌥` and `⇧` join the key after
 * them; each other token is one press, so two of them make a sequence (`'G R'`: G, then R).
 * A `then` between the steps is allowed and ignored.
 */

/** One press: a key and the modifiers held with it. */
export interface Chord {
	/** The key, lower case as `KeyboardEvent.key` reads it (`'k'`, `'?'`, `'escape'`). */
	key: string;
	/** ⌘ on a Mac, Ctrl elsewhere. */
	mod: boolean;
	ctrl: boolean;
	alt: boolean;
	shift: boolean;
}

/** The parts of a key press a chord is matched against. */
export type KeyPress = Pick<
	KeyboardEvent,
	'key' | 'code' | 'metaKey' | 'ctrlKey' | 'altKey' | 'shiftKey'
>;

const MODIFIERS: Record<string, 'mod' | 'ctrl' | 'alt' | 'shift'> = {
	'⌘': 'mod',
	mod: 'mod',
	cmd: 'mod',
	'⌃': 'ctrl',
	ctrl: 'ctrl',
	'⌥': 'alt',
	alt: 'alt',
	'⇧': 'shift',
	shift: 'shift'
};

/** Named keys, as drawn, to `KeyboardEvent.key` in lower case. */
const NAMED: Record<string, string> = {
	esc: 'escape',
	'↵': 'enter',
	return: 'enter',
	space: ' ',
	'↑': 'arrowup',
	'↓': 'arrowdown',
	'←': 'arrowleft',
	'→': 'arrowright',
	'⌫': 'backspace',
	del: 'delete'
};

/** The presses a key string asks for, in order: one for a chord, two for a sequence. */
export function parseKeys(keys: string): Chord[] {
	const chords: Chord[] = [];
	let held = { mod: false, ctrl: false, alt: false, shift: false };
	for (const token of keys.trim().split(/\s+/)) {
		const lower = token.toLowerCase();
		if (!token || lower === 'then') continue;
		const modifier = MODIFIERS[lower];
		if (modifier) {
			held[modifier] = true;
			continue;
		}
		chords.push({ key: NAMED[lower] ?? lower, ...held });
		held = { mod: false, ctrl: false, alt: false, shift: false };
	}
	return chords;
}

/** A key string as it is drawn: single letters in capitals (`'g r'` is `'G R'`). */
export function formatKeys(keys: string): string {
	return keys
		.trim()
		.split(/\s+/)
		.map((token) => (token.length === 1 ? token.toUpperCase() : token))
		.join(' ');
}

/** Whether this is a Mac (or an iPad), where ⌘ is the Command key. Read on the client only. */
export const onMac = (): boolean =>
	typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);

/**
 * Whether a press is the chord. ⌘ is the Command key on a Mac (Ctrl there stays the system's:
 * ⌃ K deletes to the line's end) and Ctrl elsewhere, where ⌃ is Ctrl too.
 */
export function matchesChord(press: KeyPress, chord: Chord, mac = onMac()): boolean {
	const held = mac
		? press.metaKey === chord.mod && press.ctrlKey === chord.ctrl
		: !press.metaKey && press.ctrlKey === (chord.mod || chord.ctrl);
	if (!held || press.altKey !== chord.alt) return false;
	const letter = /^[a-z]$/.test(chord.key);
	// Shift is part of a letter or named key; a symbol (`?`, `[`) already says whether it's held.
	if ((letter || chord.key.length > 1 || chord.shift) && press.shiftKey !== chord.shift)
		return false;
	if (press.key.toLowerCase() === chord.key) return true;
	// ⌥ turns letters into others on a Mac (⌥K is ˚): the key's place still names it.
	return letter && press.code === `Key${chord.key.toUpperCase()}`;
}
