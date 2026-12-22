import type { IconName } from '../icon/icons.js';

/**
 * A row of the command palette: a place to go (`href`), a command (`run`), a value to tick
 * (`toggle`), or a level to look inside (`level`), or a place with a level inside it.
 */
export interface CommandItem {
	/** Unique within its group; the cursor follows it as the rows change. */
	id: string;
	label: string;
	/** The heading it sits under: `'Go to'`, `'Runs'`. */
	group: string;
	/** More words it is found by, unseen. */
	keywords?: string[];
	/** Muted, after the label: a run's project, a count. */
	detail?: string;
	icon?: IconName;
	/** A colour swatch in the icon's place (a group's colour). */
	color?: string;
	/** Goes there. */
	href?: string;
	/** Does this. The palette closes first, unless `stay`. */
	run?: () => void;
	/** Shown, but neither chosen nor stepped on by the arrows. */
	disabled?: boolean;
	/** A keymap id: its keys are drawn at the row's end (`'new-run'` draws `N`). */
	shortcut?: string;
	/** Keys drawn at the row's end, when they are not in the keymap. */
	keys?: string;
	/** Opened in place with Tab or →; Enter opens it too when the row has no href or run. */
	level?: () => Level;
	/** A value in a checklist, ticked or not. */
	checked?: boolean;
	/** What ticking the value does; the palette stays open for the next. */
	toggle?: () => void;
	/** Drawn in the destructive colour (a delete waiting for its second ⌃ X). */
	danger?: boolean;
	/** Changes something outside the app or costs something (sends a message, starts a job):
	 * never the row Enter takes, even alone; ⌘ ↵ or a click runs it, and it draws `⌘ ↵`. */
	write?: boolean;
	/** Makes what was typed (a tag, a group): listed last, and only while something is typed. */
	create?: boolean;
	/** Running it leaves the palette open (a clear, a switch): more may follow. */
	stay?: boolean;
	/** ⌃ X on the row: takes away what it holds (a filter in use, a tag). */
	remove?: () => void;
	/** What ⌃ X is called in the footer (default `Remove`). */
	removeLabel?: string;
	/** More it does, offered by ⌘ K on the row after Open and Open in a new tab. */
	actions?: () => CommandItem[];
}

/** A level's field, when it takes a value instead of searching (a date, a number). */
export interface LevelInput {
	/** The ways the value applies (`≥`, `≤`); Tab flips between them. */
	ops: string[];
	placeholder: string;
	/** Applies the text the way `ops[op]` says; false when it can't (keeps the level open). */
	apply: (text: string, op: number) => boolean | void;
}

/** A place opened inside the palette: its chip above the field, and its rows. */
export interface Level {
	/** Its cache key: a level read before is shown at once by it. Unique across the app. */
	id: string;
	/** Its chip, and the field's `Search <label>…`. */
	label: string;
	placeholder?: string;
	/**
	 * Reads its rows. It only reads (it may run ahead, as the cursor rests on its row) and stops
	 * when `signal` aborts (the level was left).
	 */
	load?: (query: string, signal: AbortSignal) => Promise<CommandItem[]>;
	/** `load` searches what's typed itself (a server search): asked again, 80ms after typing.
	 * Its answer is shown whole, so it returns only rows matching the query. */
	searched?: boolean;
	/** Rows read live from state (a filter's values follow each tick), instead of loaded. */
	items?: (query: string) => CommandItem[];
	/** Its rows are values to tick: Enter, Space and Tab tick; Escape is done. */
	checklist?: boolean;
	input?: LevelInput;
	/** ⌃ X anywhere in it: clears what it sets (a column's filter). */
	clear?: () => void;
	/** Called once it is opened (not when read ahead). */
	opened?: () => void;
	/** Called when come back to from a level inside it. */
	refresh?: () => void;
}

/** What an app or a page adds to the palette's top level. */
export interface PaletteSource {
	/** A source registered with the id of one already there stands in for it until removed. */
	id: string;
	/** Its rows, read live from state; `query` is what's typed. */
	items?: (query: string) => CommandItem[];
	/** Searches elsewhere as something is typed (a server search), 80ms after typing. Its
	 * answer is shown whole, so it returns only rows matching the query. */
	search?: (query: string, signal: AbortSignal) => Promise<CommandItem[]>;
	/** Where its rows sit with nothing typed: lower first (default 0, then as registered). */
	order?: number;
	/** Lifts its rows' scores (Recent: 1.25, above an equal match elsewhere). */
	boost?: number;
}

/** A row as the palette draws it. */
export interface PaletteRow {
	/** Unique in the list: its group and id. The view's element id and `{#each}` key. */
	key: string;
	item: CommandItem;
	/** Keys to draw at its end, from its `shortcut` or `keys`. */
	keys?: string;
	/** Found by its source for exactly what's typed (a server search): a sure match. */
	answered?: boolean;
}

/** A heading and its rows. */
export interface PaletteSection {
	name: string;
	rows: PaletteRow[];
	/** Rows past the cap: a search away, or shown by "Show all". */
	more: number;
}

/** A footer hint: what a key does to the row in the cursor. */
export interface PaletteAction {
	label: string;
	keys: string;
}
