import { createSubscriber } from 'svelte/reactivity';

/** What `persisted` is told. */
export interface PersistedOptions<T> {
	/** Reads a kept value into one this state can use, or `undefined` for one it can't (an older
	 * shape): the initial value stands in. Unset, any value read back is used. */
	read?: (kept: unknown) => T | undefined;
	/** How long writes wait for more before one is made, in ms (default 150). */
	debounce?: number;
}

/** How long writes wait by default: a drag or a run of keys makes one write. */
export const PERSIST_DEBOUNCE = 150;

/** Writes waiting, flushed when the page is hidden so none is lost to a closed tab. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a queue, never rendered
const pending = new Set<Persisted<unknown>>();
if (typeof window !== 'undefined')
	window.addEventListener('pagehide', () => {
		for (const state of pending) state.flush();
	});

/**
 * A rune state kept in this browser (localStorage) between visits, and in step across its tabs:
 * a sidebar's width, a table's sort, a tab last open. On the server, and where storage is
 * refused (private mode, full), it is a plain state at its initial value. Assign a new value to
 * `current` to keep it: changes made inside the value (`current.push`) are not written.
 *
 *   const sort = persisted<Sort | null>('flock:runs:sort', null);
 *   <DataTable bind:sort={sort.current} ... />
 */
export class Persisted<T> {
	#value: T;
	readonly #key: string;
	readonly #initial: T;
	readonly #parse: ((kept: unknown) => T | undefined) | undefined;
	readonly #debounce: number;
	readonly #subscribe: () => void;
	#timer: ReturnType<typeof setTimeout> | undefined;

	constructor(
		key: string,
		initial: T,
		{ read, debounce = PERSIST_DEBOUNCE }: PersistedOptions<T> = {}
	) {
		this.#key = key;
		this.#initial = initial;
		this.#parse = read;
		this.#debounce = debounce;
		this.#value = $state(this.#read(storage()?.getItem(key) ?? null));
		// Another tab's write arrives as a storage event: listened to while the value is read.
		this.#subscribe = createSubscriber((update) => {
			const onstorage = (e: StorageEvent) => {
				if (e.key !== this.#key || e.storageArea !== storage()) return;
				this.#value = this.#read(e.newValue);
				update();
			};
			window.addEventListener('storage', onstorage);
			return () => window.removeEventListener('storage', onstorage);
		});
	}

	/** The value: kept, another tab's latest, or the initial one. */
	get current(): T {
		this.#subscribe();
		return this.#value;
	}

	set current(value: T) {
		this.#value = value;
		clearTimeout(this.#timer);
		pending.add(this as Persisted<unknown>);
		this.#timer = setTimeout(() => this.flush(), this.#debounce);
	}

	/** Writes a waiting change now. */
	flush() {
		clearTimeout(this.#timer);
		if (!pending.delete(this as Persisted<unknown>)) return;
		try {
			storage()?.setItem(this.#key, JSON.stringify($state.snapshot(this.#value)));
		} catch {
			// Full, or refused: kept for this visit.
		}
	}

	/** Back to the initial value, and nothing kept: a waiting write is dropped. */
	reset() {
		clearTimeout(this.#timer);
		pending.delete(this as Persisted<unknown>);
		this.#value = this.#initial;
		try {
			storage()?.removeItem(this.#key);
		} catch {
			// Refused: nothing was kept.
		}
	}

	#read(raw: string | null): T {
		if (raw === null) return this.#initial;
		try {
			const value = JSON.parse(raw);
			const kept = this.#parse ? this.#parse(value) : value;
			// Only `undefined` means nothing usable: a kept `null` (a sort cleared) is a value.
			return kept === undefined ? this.#initial : kept;
		} catch {
			return this.#initial;
		}
	}
}

/** localStorage, or null on the server and where reading it throws (blocked storage). */
function storage(): Storage | null {
	try {
		return typeof localStorage === 'undefined' ? null : localStorage;
	} catch {
		return null;
	}
}

/** A state kept in this browser under `key`: see `Persisted`. */
export function persisted<T>(key: string, initial: T, options?: PersistedOptions<T>): Persisted<T> {
	return new Persisted(key, initial, options);
}
