/**
 * A map that keeps at most `max` entries, the least used let go first. Reading or writing an
 * entry makes it the freshest; iteration runs oldest to freshest.
 */
export class LruCache<K, V> {
	readonly max: number;
	#map = new Map<K, V>();

	constructor(max: number) {
		if (!(max >= 1)) throw new RangeError(`An LruCache keeps at least 1 entry, not ${max}`);
		this.max = max;
	}

	get size(): number {
		return this.#map.size;
	}

	has(key: K): boolean {
		return this.#map.has(key);
	}

	/** The value kept for `key`, which becomes the freshest. */
	get(key: K): V | undefined {
		if (!this.#map.has(key)) return undefined;
		const value = this.#map.get(key)!;
		this.#map.delete(key);
		this.#map.set(key, value);
		return value;
	}

	/** Keeps `value` as the freshest, letting the oldest go past `max`. */
	set(key: K, value: V): this {
		this.#map.delete(key);
		this.#map.set(key, value);
		if (this.#map.size > this.max) this.#map.delete(this.#map.keys().next().value!);
		return this;
	}

	delete(key: K): boolean {
		return this.#map.delete(key);
	}

	clear() {
		this.#map.clear();
	}

	/** The keys, oldest first. */
	keys(): IterableIterator<K> {
		return this.#map.keys();
	}
}
