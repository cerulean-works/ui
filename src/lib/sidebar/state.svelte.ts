import { createContext } from 'svelte';

/** The sidebar's width bounds and default, in px. */
export const SIDEBAR_WIDTH = { min: 200, max: 420, default: 244 } as const;

/** Below this window width the sidebar is a drawer over the page, closed until asked for. */
export const DRAWER_BELOW = 768;

/** The cookie that keeps a sidebar's `open` and `width` between visits: `cui-sidebar-flock`. */
export const sidebarCookie = (key: string): string => `cui-sidebar-${key}`;

export interface SidebarStateOptions {
	/** Keeps `open` and `width` between visits, in the cookie `sidebarCookie(key)`; unset, not
	 * kept. */
	key?: string;
	/**
	 * That cookie's value as the server read it (`cookies.get(sidebarCookie('flock'))`, passed
	 * down from the root layout's load), so a hidden or resized sidebar is so in the first paint.
	 * Without it the browser reads the cookie, after the server has drawn the defaults.
	 */
	kept?: string | null;
}

/**
 * Whether the sidebar shows and how wide it is: one per app, set in the root layout, read by
 * `Sidebar.Root` and every `Sidebar.Toggle`. Hiding and showing are instant (Linear's): the
 * page takes the space in the same frame.
 *
 *   const sidebar = setSidebar(new SidebarState({ key: 'flock', kept: data.sidebar }));
 */
export class SidebarState {
	/** Shown beside the page, in a wide window. */
	open = $state(true);
	/** Open over the page as a drawer, in a narrow one: closed on each visit. */
	drawerOpen = $state(false);
	/** Its width in px, between `SIDEBAR_WIDTH.min` and `.max`. */
	width = $state<number>(SIDEBAR_WIDTH.default);
	/** The window is narrow: the sidebar is a drawer. Set by `Sidebar.Root`. */
	drawer = $state(false);
	readonly #key: string | undefined;

	constructor({ key, kept }: SidebarStateOptions = {}) {
		this.#key = key && sidebarCookie(key);
		if (!this.#key) return;
		const value = kept ?? (typeof document === 'undefined' ? null : this.#read(this.#key));
		// `open.width`, as `#keep` writes it: `0.280` is hidden at 280px. Anything else is ignored.
		const [open, width] = (value ?? '').split('.');
		if (open === '0' || open === '1') this.open = open === '1';
		if (/^\d+$/.test(width ?? '')) this.width = this.#bound(Number(width));
	}

	/** Whether it shows now: beside the page, or as a drawer over it. */
	get shown(): boolean {
		return this.drawer ? this.drawerOpen : this.open;
	}

	/** Hides or shows it at once; in a narrow window, opens or closes the drawer. */
	toggle() {
		if (this.drawer) this.drawerOpen = !this.drawerOpen;
		else this.open = !this.open;
		this.#keep();
	}

	/** Sets the width, held between the bounds. */
	resize(width: number) {
		this.width = this.#bound(width);
		this.#keep();
	}

	/** A drawer closes after a place is chosen; a sidebar beside the page stays. */
	chosen() {
		this.drawerOpen = false;
	}

	#bound(width: number): number {
		return Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)));
	}

	#read(name: string): string | null {
		const pair = document.cookie.split('; ').find((c) => c.startsWith(`${name}=`));
		return pair ? pair.slice(name.length + 1) : null;
	}

	#keep() {
		if (!this.#key || typeof document === 'undefined') return;
		const value = `${this.open ? 1 : 0}.${this.width}`;
		document.cookie = `${this.#key}=${value}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
	}
}

const [getContext, setContext, hasContext] = createContext<SidebarState>();

/** Makes the sidebar state the one every part below reads (the root layout). */
export function setSidebar(state: SidebarState): SidebarState {
	return setContext(state);
}

/** The sidebar state the root layout set, or null in an app without one (the page header asks). */
export function findSidebar(): SidebarState | null {
	return hasContext() ? getContext() : null;
}

/** The sidebar state the root layout set. */
export function getSidebar(): SidebarState {
	if (!hasContext()) throw new Error('No sidebar: call setSidebar(new SidebarState()) first');
	return getContext();
}
