import { describe, expect, it } from 'vitest';
import { formatKeys, matchesChord, parseKeys, type KeyPress } from './chords.js';

const press = (key: string, held: Partial<KeyPress> = {}): KeyPress => ({
	key,
	code: '',
	metaKey: false,
	ctrlKey: false,
	altKey: false,
	shiftKey: false,
	...held
});

const bare = { mod: false, ctrl: false, alt: false, shift: false };

describe('parseKeys', () => {
	it('reads a chord with its modifiers', () => {
		expect(parseKeys('⌘ K')).toEqual([{ ...bare, key: 'k', mod: true }]);
		expect(parseKeys('⇧ S')).toEqual([{ ...bare, key: 's', shift: true }]);
		expect(parseKeys('Ctrl Alt x')).toEqual([{ ...bare, key: 'x', ctrl: true, alt: true }]);
	});

	it('reads two presses as a sequence, with or without then', () => {
		const gr = [
			{ ...bare, key: 'g' },
			{ ...bare, key: 'r' }
		];
		expect(parseKeys('G R')).toEqual(gr);
		expect(parseKeys('g then r')).toEqual(gr);
		expect(parseKeys('  G   then  , ')).toEqual([gr[0], { ...bare, key: ',' }]);
	});

	it('names keys as KeyboardEvent does', () => {
		expect(parseKeys('Esc')[0].key).toBe('escape');
		expect(parseKeys('↵')[0].key).toBe('enter');
		expect(parseKeys('↑')[0].key).toBe('arrowup');
		expect(parseKeys('Space')[0].key).toBe(' ');
		expect(parseKeys('?')[0].key).toBe('?');
	});

	it('reads nothing from an empty string', () => {
		expect(parseKeys('')).toEqual([]);
		expect(parseKeys('⌘')).toEqual([]);
	});
});

describe('formatKeys', () => {
	it('draws single letters in capitals', () => {
		expect(formatKeys('g r')).toBe('G R');
		expect(formatKeys(' ⌘  k ')).toBe('⌘ K');
		expect(formatKeys('Esc')).toBe('Esc');
	});
});

describe('matchesChord', () => {
	const [cmdK] = parseKeys('⌘ K');

	it('takes ⌘ for ⌘ on a Mac, leaving Ctrl to the system there, and Ctrl elsewhere', () => {
		expect(matchesChord(press('k', { metaKey: true }), cmdK, true)).toBe(true);
		expect(matchesChord(press('K', { metaKey: true }), cmdK, true)).toBe(true);
		expect(matchesChord(press('k', { ctrlKey: true }), cmdK, true)).toBe(false);
		expect(matchesChord(press('k', { ctrlKey: true }), cmdK, false)).toBe(true);
		expect(matchesChord(press('k', { metaKey: true }), cmdK, false)).toBe(false);
		expect(matchesChord(press('k'), cmdK, true)).toBe(false);
		expect(matchesChord(press('k'), cmdK, false)).toBe(false);
	});

	it('refuses a modifier the chord does not ask for', () => {
		const [k] = parseKeys('K');
		expect(matchesChord(press('k'), k)).toBe(true);
		expect(matchesChord(press('k', { metaKey: true }), k)).toBe(false);
		expect(matchesChord(press('k', { ctrlKey: true }), k)).toBe(false);
		expect(matchesChord(press('k', { altKey: true }), k)).toBe(false);
		expect(matchesChord(press('K', { shiftKey: true }), k)).toBe(false);
	});

	it('holds ⌃ to Ctrl alone', () => {
		const [ctrlX] = parseKeys('⌃ X');
		for (const mac of [true, false]) {
			expect(matchesChord(press('x', { ctrlKey: true }), ctrlX, mac)).toBe(true);
			expect(matchesChord(press('x', { metaKey: true }), ctrlX, mac)).toBe(false);
		}
	});

	it('lets a symbol say for itself whether shift is held', () => {
		const [question] = parseKeys('?');
		expect(matchesChord(press('?', { shiftKey: true }), question)).toBe(true);
		const [shiftS] = parseKeys('⇧ S');
		expect(matchesChord(press('S', { shiftKey: true }), shiftS)).toBe(true);
		expect(matchesChord(press('s'), shiftS)).toBe(false);
	});

	it('finds a letter by its place when ⌥ changes it', () => {
		const [altK] = parseKeys('⌥ K');
		expect(matchesChord(press('˚', { altKey: true, code: 'KeyK' }), altK)).toBe(true);
		expect(matchesChord(press('˚', { altKey: true, code: 'KeyJ' }), altK)).toBe(false);
	});
});
