import { createContext } from 'svelte';

/** The sidebar's width bounds and default, in px. */
export const SIDEBAR_WIDTH = { min: 200, max: 420, default: 244 } as const;

/** Below this window width the sidebar is a drawer over the page, closed until asked for. */
export const DRAWER_BELOW = 768;

export interface SidebarStateOptions {
	/** Where `open` and `width` are kept between visits (localStorage); unset, not kept. */
	key?: string;
}

/**
 * Whether the sidebar shows and how wide it is: one per app, set in the root layout, read by
 * `Sidebar.Root` and every `Sidebar.Toggle`. Hiding and showing are instant (Linear's): the
 * page takes the space in the same frame.
 *
 *   const sidebar = setSidebar(new SidebarState({ key: 'flock' }));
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

	constructor({ key }: SidebarStateOptions = {}) {
		this.#key = key && `cui-sidebar:${key}`;
		if (!this.#key || typeof localStorage === 'undefined') return;
		try {
			const kept = JSON.parse(localStorage.getItem(this.#key) ?? 'null');
			if (typeof kept?.open === 'boolean') this.open = kept.open;
			if (typeof kept?.width === 'number') this.resize(kept.width);
		} catch {
			// A value from an older shape: start from the defaults.
		}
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
		this.width = Math.round(Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, width)));
		this.#keep();
	}

	/** A drawer closes after a place is chosen; a sidebar beside the page stays. */
	chosen() {
		this.drawerOpen = false;
	}

	#keep() {
		if (!this.#key || typeof localStorage === 'undefined') return;
		localStorage.setItem(this.#key, JSON.stringify({ open: this.open, width: this.width }));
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
