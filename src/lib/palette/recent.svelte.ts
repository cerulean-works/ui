import type { IconName } from '../icon/icons.js';
import type { CommandItem, PaletteSource } from './types.js';
import { words } from '../words/index.js';

/** A page opened lately, as the palette's Recent lists it. Only its address and name are kept. */
export interface Visit {
	href: string;
	label: string;
	icon?: IconName;
	/** Where it lives, muted beside it and found by it: a run's project. */
	detail?: string;
}

export interface RecentOptions {
	/** Its localStorage key: `flock:recent`. */
	key: string;
	/** Visits kept (default 8). */
	max?: number;
}

export interface RecentSourceOptions {
	/** The page's path: its own visit is left out. */
	current?: () => string;
	/** Rows listed (default 5). */
	shown?: number;
	/** Where its rows sit with nothing typed (default -1, first). */
	order?: number;
	/** More of a row: a level to look inside, keys. */
	extend?: (visit: Visit) => Partial<CommandItem>;
}

/**
 * A page's path, without its query or a plain fragment: one place, however filtered or sorted.
 * A hash route (`/console#/projects/a?tab=x`, SvelteKit's hash router) keeps its route.
 */
export function pathOf(href: string): string {
	const at = href.indexOf('#');
	const path = (at < 0 ? href : href.slice(0, at)).split('?')[0];
	const hash = at < 0 ? '' : href.slice(at);
	return hash.startsWith('#/') ? path + hash.split('?')[0] : path;
}

/** What Recent lifts its rows' scores by: above an equal match elsewhere. */
export const RECENT_BOOST = 1.25;

/** A visit the palette can show and search: an href and a label, and a detail if any, as text. */
const wellFormed = (v: unknown): v is Visit => {
	const o = v as Partial<Visit> | null;
	return (
		typeof o?.href === 'string' &&
		typeof o.label === 'string' &&
		(o.detail === undefined || typeof o.detail === 'string')
	);
};

/**
 * The pages opened lately, newest first, kept in this browser: the palette lists them first.
 * Record a page once it has loaded, and never one that failed (a 404, no access), so Recent never
 * offers a dead end:
 *
 *   const recent = new RecentVisits({ key: 'flock:recent' });
 *   afterNavigate(({ to }) =>
 *     page.status < 400 && recent.record({ href: to.url.pathname, label }));
 *   $effect(() => palette.source(recent.source({ current: () => page.url.pathname })));
 */
export class RecentVisits {
	all = $state<Visit[]>([]);
	readonly #key: string;
	readonly #max: number;
	#scope: string | null = null;

	constructor({ key, max = 8 }: RecentOptions) {
		this.#key = key;
		this.#max = max;
		this.all = this.#read();
	}

	/**
	 * Keeps the list per signed-in user (another user on this browser keeps their own). A visit
	 * recorded before the user was known (a page's effect can run first) is theirs.
	 */
	use(user: string) {
		if (user === this.#scope) return;
		const early = this.#scope === null ? this.all : [];
		this.#scope = user;
		this.all = this.#merge(early, this.#read());
		if (early.length) this.#save();
		// The list kept before the user was known is theirs now: none stays outside any user.
		try {
			localStorage.removeItem(this.#key);
		} catch {
			// Private mode: nothing was kept.
		}
	}

	/** Puts the visit first; an earlier visit to the same path gives way to it. */
	record(visit: Visit) {
		// A page with no title yet records nothing, rather than a row search would throw on.
		if (!wellFormed(visit)) return;
		this.all = this.#merge([visit], this.all);
		this.#save();
	}

	/** A page that's gone (deleted, no access any more): dropped from the list. */
	forget(href: string) {
		const at = pathOf(href);
		this.all = this.all.filter((v) => pathOf(v.href) !== at);
		this.#save();
	}

	/** The palette's Recent: each place once, the page itself left out, lifted 1.25. */
	source({ current, shown = 5, order = -1, extend }: RecentSourceOptions = {}): PaletteSource {
		return {
			id: 'recent',
			order,
			boost: RECENT_BOOST,
			items: () => {
				const here = current?.();
				return this.all
					.filter((v) => pathOf(v.href) !== here)
					.slice(0, shown)
					.map((v) => ({
						id: pathOf(v.href),
						label: v.label,
						group: words().recent,
						href: v.href,
						icon: v.icon ?? 'clock',
						detail: v.detail,
						keywords: v.detail ? [v.detail] : undefined,
						...extend?.(v)
					}));
			}
		};
	}

	/** The lists joined, first wins per path, cut to the cap. */
	#merge(first: Visit[], then: Visit[]): Visit[] {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a local, never rendered
		const seen = new Set<string>();
		return [...first, ...then]
			.filter((v) => {
				const at = pathOf(v.href);
				if (seen.has(at)) return false;
				seen.add(at);
				return true;
			})
			.slice(0, this.#max);
	}

	get #storageKey(): string {
		return this.#scope === null ? this.#key : `${this.#key}.${this.#scope}`;
	}

	#read(): Visit[] {
		if (typeof localStorage === 'undefined') return [];
		try {
			const raw = JSON.parse(localStorage.getItem(this.#storageKey) ?? '[]');
			return Array.isArray(raw) ? raw.filter(wellFormed) : [];
		} catch {
			return [];
		}
	}

	#save() {
		try {
			localStorage.setItem(this.#storageKey, JSON.stringify(this.all));
		} catch {
			// Private mode, or full: kept for this visit.
		}
	}
}
