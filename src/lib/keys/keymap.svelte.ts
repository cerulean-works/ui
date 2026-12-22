import { createContext, untrack } from 'svelte';
import type { Attachment } from 'svelte/attachments';
import { hint } from '../hint/hint.svelte.js';
import type { IconName } from '../icon/icons.js';
import { formatKeys, matchesChord, parseKeys, type Chord } from './chords.js';

/**
 * The keymap: every place and shortcut of an app, declared once. The palette's Go to rows, the
 * `G` jumps, nav hints and the `?` sheet all read it, so a key is written in one place only.
 *
 *   const keymap = new Keymap({ navigate: (href) => goto(href), places: [...], shortcuts: [...] });
 *   setKeymap(keymap);
 *
 * A page adds its own while it is shown, and they go when it unmounts:
 *
 *   const keymap = getKeymap();
 *   $effect(() => keymap.register({ shortcuts: [{ id: 'new-run', ... }] }));
 */

/** A place to go: a palette row under Go to, and a `G` jump when it has a key. */
export interface Place {
	id: string;
	label: string;
	href: string;
	/** Its jump, `G` then a key: `'G R'`. */
	key?: string;
	icon?: IconName;
	/** More words the palette finds it by. */
	keywords?: string[];
	/** Its heading in the palette (default `Go to`). */
	group?: string;
	/** The place it sits under in the app's chrome: listed under it while either is open. */
	parent?: string;
	/** A count at the row's end in the chrome (open issues, unread). */
	count?: number | string;
	/** Only while this is true (the viewer's role allows it): left out everywhere otherwise. */
	when?: () => boolean;
	/** False: found in the palette and by its key, but not listed in the sidebar or bottom bar. */
	nav?: boolean;
	/** Current only on its own href, not the pages under it (an org's Runs over its projects). */
	exact?: boolean;
	/** More paths it holds, beside its href: Fleet holds `/nodes` too. */
	match?: string[];
}

/** A shortcut: run by its keys, listed in the `?` sheet. */
export interface Shortcut {
	id: string;
	/** What it does, as the sheet lists it: `'New run'`. */
	label: string;
	/** As drawn: `'⌘ K'`, `'N'`, `'⇧ S'`, `'G R'`. */
	keys: string;
	/** More keys that run it, not drawn: `['+']` beside `'='` for zoom in. */
	also?: string[];
	/** Its heading in the sheet (default `General`). */
	group?: string;
	/** What the keys do. Without it the shortcut is only listed (keys a list or field handles). */
	run?: (event: KeyboardEvent) => void;
	/** Only while this is true (a selection exists, an editor is open). */
	when?: () => boolean;
	/** Also while typing in a field or with a dialog open (⌘ K, ⌘ S). */
	anywhere?: boolean;
}

export interface KeymapOptions {
	/** Goes to an href: `(href) => goto(href)` in SvelteKit. */
	navigate: (href: string) => void;
	places?: Place[];
	shortcuts?: Shortcut[];
}

/** A heading of the `?` sheet and its rows, keys ready to draw. */
export interface ShortcutGroup {
	name: string;
	items: { id: string; label: string; keys: string }[];
}

interface Registration {
	places: Place[];
	shortcuts: Shortcut[];
}

/** A key binding the keymap answers: a place's jump or a shortcut's run. */
interface Binding {
	chords: Chord[];
	anywhere: boolean;
	run: (event: KeyboardEvent) => void;
}

/** How long the second key of a sequence (`G`, then `R`) is waited for. */
export const SEQUENCE_MS = 1200;

const PLACES_GROUP = 'Go to';
const DEFAULT_GROUP = 'General';

export class Keymap {
	#registrations = $state.raw<Registration[]>([]);
	#navigate: (href: string) => void;
	/** The bindings that may follow the first key of a sequence just pressed. */
	#waiting: Binding[] = [];
	#timer: ReturnType<typeof setTimeout> | undefined;

	/** Every place, in the order registered; a later one with the same id replaces it. */
	readonly places = $derived(
		latest(this.#registrations.flatMap((r) => r.places)).filter((p) => p.when?.() !== false)
	);
	/** Every shortcut, in the order registered; a later one with the same id replaces it. */
	readonly shortcuts = $derived(latest(this.#registrations.flatMap((r) => r.shortcuts)));

	constructor({ navigate, places = [], shortcuts = [] }: KeymapOptions) {
		this.#navigate = navigate;
		this.#registrations = [{ places, shortcuts }];
	}

	/** Adds places and shortcuts; the function returned takes them away again. */
	register({ places = [], shortcuts = [] }: Partial<Registration>): () => void {
		const registration = { places, shortcuts };
		// Untracked: called from an effect, which must not rerun on the list it adds to.
		untrack(() => (this.#registrations = [...this.#registrations, registration]));
		return () => {
			untrack(() => (this.#registrations = this.#registrations.filter((r) => r !== registration)));
		};
	}

	/** The keys of a place or shortcut, as drawn (`'G R'`, `'⌘ K'`), if it has any. */
	lookup(id: string): string | undefined {
		const keys =
			this.shortcuts.find((s) => s.id === id)?.keys ?? this.places.find((p) => p.id === id)?.key;
		return keys ? formatKeys(keys) : undefined;
	}

	/**
	 * Ties a button or menu item to the shortcut or place `id`: its hint reads the label and keys
	 * from the keymap (`New run  N`), so the chip can't drift from the binding, and it is marked
	 * `data-action` as reachable by keys (`unreachable` lists what isn't). `label` stands in for
	 * the keymap's.
	 *
	 *   <Button icon="plus" {@attach keymap.action('new-run')} onclick={newRun} />
	 */
	action(id: string, label?: string): Attachment<HTMLElement> {
		return (node) => {
			const s = this.shortcuts.find((x) => x.id === id);
			const p = s ? undefined : this.places.find((x) => x.id === id);
			const keys = this.lookup(id);
			const name = label ?? s?.label ?? p?.label ?? '';
			node.dataset.action = id;
			const unhint = hint(keys ? `${name}  ${keys}` : name)(node);
			return () => {
				delete node.dataset.action;
				if (typeof unhint === 'function') unhint();
			};
		};
	}

	/** Goes to an href, as the app navigates. */
	navigate(href: string) {
		this.#navigate(href);
	}

	/**
	 * The `?` sheet: General first, then Go to (the places' jumps), then the other groups in the
	 * order registered. Shortcuts whose `when` is false are left out.
	 */
	groups(): ShortcutGroup[] {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- built and returned, never rendered
		const groups = new Map<string, ShortcutGroup['items']>([
			[DEFAULT_GROUP, []],
			[PLACES_GROUP, []]
		]);
		const add = (name: string, item: ShortcutGroup['items'][number]) => {
			const items = groups.get(name) ?? [];
			items.push(item);
			groups.set(name, items);
		};
		for (const s of this.shortcuts) {
			if (s.when?.() === false) continue;
			add(s.group ?? DEFAULT_GROUP, { id: s.id, label: s.label, keys: formatKeys(s.keys) });
		}
		for (const p of this.places) {
			if (p.key) add(PLACES_GROUP, { id: p.id, label: p.label, keys: formatKeys(p.key) });
		}
		return [...groups]
			.filter(([, items]) => items.length)
			.map(([name, items]) => ({ name, items }));
	}

	/**
	 * Answers a key press: runs the shortcut or goes to the place it is the keys of. The first key
	 * of a sequence waits {@link SEQUENCE_MS} for the second. `blocked` (typing in a field, a
	 * dialog open) leaves only the `anywhere` shortcuts. True when the press was taken.
	 */
	press(event: KeyboardEvent, blocked = false): boolean {
		// Taken by someone else: a sequence waiting for its second key is over too.
		if (event.defaultPrevented) {
			this.#stopWaiting();
			return false;
		}
		const waiting = this.#waiting;
		if (waiting.length) {
			this.#stopWaiting();
			const next = waiting.find((b) => matchesChord(event, b.chords[1]));
			if (!next || (blocked && !next.anywhere)) return false;
			event.preventDefault();
			next.run(event);
			return true;
		}
		const bindings = this.#bindings().filter((b) => b.anywhere || !blocked);
		const starts = bindings.filter(
			(b) => b.chords.length === 2 && matchesChord(event, b.chords[0])
		);
		if (starts.length) {
			this.#waiting = starts;
			this.#timer = setTimeout(() => this.#stopWaiting(), SEQUENCE_MS);
			return true;
		}
		const single = bindings.find((b) => b.chords.length === 1 && matchesChord(event, b.chords[0]));
		if (!single) return false;
		event.preventDefault();
		single.run(event);
		return true;
	}

	#stopWaiting() {
		clearTimeout(this.#timer);
		this.#waiting = [];
	}

	/** What the keys can do now: shortcuts, then jumps, the latest first (a page's over the app's). */
	#bindings(): Binding[] {
		const places = this.places
			.filter((p) => p.key)
			.map((p) => ({
				chords: parseKeys(p.key!),
				anywhere: false,
				run: () => this.#navigate(p.href)
			}));
		const shortcuts = this.shortcuts
			.filter((s) => s.run && s.when?.() !== false)
			.flatMap((s) =>
				[s.keys, ...(s.also ?? [])].map((keys) => ({
					chords: parseKeys(keys),
					anywhere: !!s.anywhere,
					run: s.run!
				}))
			);
		return [...shortcuts.reverse(), ...places.reverse()];
	}
}

/**
 * The place a path is in: the longest href (or `match` path) it starts with, so a run is under
 * Runs. A root place (`/`, a hash router's `#/`) and an `exact` one hold only themselves: Home is
 * not current on every page.
 */
export function placeAt(places: Place[], path: string): Place | null {
	let best: Place | null = null;
	let bestLength = 0;
	for (const p of places) {
		for (const href of [p.href, ...(p.match ?? [])]) {
			const base = href.replace(/\/$/, '');
			const root = !base || base.endsWith('#');
			const exact = root || (p.exact && href === p.href);
			const inside = path === href || (!exact && path.startsWith(base + '/'));
			if (inside && href.length > bestLength) {
				best = p;
				bestLength = href.length;
			}
		}
	}
	return best;
}

/** The list with each id kept once, its latest entry in its first entry's place. */
export function latest<T extends { id: string }>(list: T[]): T[] {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a local, never rendered
	const byId = new Map<string, T>();
	for (const item of list) byId.set(item.id, item);
	return [...byId.values()];
}

const [getContext, setContext, hasContext] = createContext<Keymap>();

/** Makes the keymap the one every component below reads (the root layout). */
export function setKeymap(keymap: Keymap): Keymap {
	return setContext(keymap);
}

/** A keymap was set above: a part that works without one (in a test, a page alone) asks first. */
export function hasKeymap(): boolean {
	return hasContext();
}

/** The keymap the root layout set, or null in an app without one. */
export function findKeymap(): Keymap | null {
	return hasContext() ? getContext() : null;
}

/** The keymap the root layout set. Call it while a component initialises. */
export function getKeymap(): Keymap {
	if (!hasContext()) throw new Error('No keymap: call setKeymap(new Keymap(...)) in the layout');
	return getContext();
}
