import { createContext, untrack } from 'svelte';
import { latest, type Keymap } from '../keys/keymap.svelte.js';
import { LruCache } from './lru.js';
import { enterDefault, searchScore, spelledIn } from './search.js';
import type {
	CommandItem,
	Level,
	PaletteAction,
	PaletteRow,
	PaletteSection,
	PaletteSource
} from './types.js';
import { words } from '../words/index.js';

/**
 * The command palette's behaviour, with nothing drawn: what is open, what's typed, the rows
 * (searched, sectioned, best first), the row in the cursor, what loads, and every key. A view
 * renders `sections`, binds its field to `query` and hands its keys to `keydown`.
 *
 *   const palette = new PaletteController({ keymap });
 *   setPalette(palette);
 *
 * Apps and pages add rows with sources, which go when the page does:
 *
 *   const palette = getPalette();
 *   $effect(() => palette.source({ id: 'projects', items: () => projects.map(...) }));
 *
 * Levels open in place (Tab, →) and back (Backspace, ←, Escape); a level read before shows at
 * once and is read again behind. Answers are kept per palette, so a level opened in one ⌘ K
 * is there in the next.
 */

export interface PaletteOptions {
	/** The app's keymap: its places become Go to rows, rows draw their shortcut's keys from it,
	 * and it navigates. */
	keymap?: Keymap;
	/** Goes to a row's href; default the keymap's, else a full page load. */
	navigate?: (href: string) => void;
	/** `dialog` (⌘ K, default), `inline` (a field on a page whose rows open under it: they
	 * peek on focus and show in full on typing or ↓) or `bar` (the field in the bottom bar, its
	 * rows opening above it; open and closed as the dialog is). */
	variant?: 'dialog' | 'inline' | 'bar';
	/** The field's placeholder at the top level (default `Search or jump to…`). */
	placeholder?: string;
	/** Rows shown per section; the rest are a search away (default 50). */
	perSection?: number;
	/** Rows shown per section at the top level before anything is typed (default 8). */
	idlePerSection?: number;
	/** Reads a place ahead (SvelteKit's `preloadData`): called for the row in the cursor once it
	 * has rested, so choosing it is no slower than a click on a link. */
	preload?: (href: string) => unknown;
	/** Levels' answers kept (default 300). */
	cacheSize?: number;
	/** A row was chosen, or Escape had nothing left to undo (the inline field blurs). */
	onclose?: () => void;
	/**
	 * Characters typed first that keep the search to one group, by its heading:
	 * `{ '>': 'Actions', '@': 'Nodes' }`. The group shows as a chip; deleting the character
	 * lets the search go wide again.
	 */
	scopes?: Record<string, string>;
	/**
	 * What ⌘ K on any row offers after Open and Open in a new tab: `Ask about this`. Given (or a
	 * row's own `actions`), ⌘ K on a row lists them; otherwise ⌘ K closes the palette.
	 */
	rowActions?: (item: CommandItem) => CommandItem[];
	/** Opens a place in a new tab (⇧ ↵, Open in a new tab); default `window.open`. */
	openInNewTab?: (href: string) => void;
}

/** The rest before a typed search is sent, and before the row in the cursor is read ahead. */
export const REST_MS = 80;

/** The section that lifts the best match above the others, which keep their order. */
/** The bar's fold (its `--bar-motion`), and a frame: its rows are kept until it has folded. */
const BAR_FOLD_MS = 160;

/** The section holding the best match; drawn as `words().topHit`. */
export const TOP_HIT = 'Top hit';

/** The keys that run a write row (`CommandItem.write`). */
export const WRITE_KEYS = '⌘ ↵';

interface Frame {
	level: Level;
	/** The key of the row it was opened from: the cursor goes back to it. */
	from: string | null;
}

/** A row as matched: its item and how much its source lifts it. */
interface Candidate {
	item: CommandItem;
	boost: number;
	/** Found by its source for exactly what's typed: kept, even matching on what isn't shown
	 * here (a run's owner, its id). */
	answered?: boolean;
	/** The section it shows in, when not its own group (the Top hit); the item keeps its group. */
	section?: string;
}

/** What a level's read or a source's search answered, and the search it was for. */
interface Answer {
	query: string;
	items: CommandItem[];
}

const NO_ANSWER: Answer = { query: '', items: [] };

export class PaletteController {
	readonly variant: 'dialog' | 'inline' | 'bar';
	readonly #keymap: Keymap | undefined;
	readonly #navigate: (href: string) => void;
	readonly #options: PaletteOptions;
	readonly #perSection: number;
	readonly #idlePerSection: number;
	readonly #cache: LruCache<string, CommandItem[]>;
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read on demand, never rendered
	readonly #inFlight = new Map<string, Promise<CommandItem[]>>();

	#open = $state(false);
	#query = $state('');
	#foldTimer: ReturnType<typeof setTimeout> | undefined;
	#stack = $state.raw<Frame[]>([]);
	/** The open level's rows, as last loaded. */
	#loaded = $state.raw<Answer>(NO_ANSWER);
	/** Each searching source's last answer, narrowed here while the next is on its way. */
	#found = $state.raw<Record<string, Answer>>({});
	/** Every source registered, in order; a later one with the same id stands in for it. */
	#sources = $state.raw<PaletteSource[]>([]);
	/** The sources in use: each id once, its latest. */
	readonly #inUse = $derived(latest(this.#sources));
	/** The key of the row the cursor was put on; one not (yet) listed is held until it is. Null
	 * until the cursor moves after each search: it sits on `enterDefault`'s row. */
	#active = $state<string | null>(null);
	#op = $state(0);
	#levelLoading = $state(false);
	#searching = $state(false);
	#failed = $state(false);
	#expanded = $state(false);
	#peek = $state(false);
	#direction = $state<1 | -1>(1);
	/** Sections shown whole ("Show all"), until the palette closes. */
	#whole = $state.raw<string[]>([]);
	/** Opened inside a level (`show(level)`): Escape there closes, as it opened. */
	#started = false;

	#levelTimer: ReturnType<typeof setTimeout> | undefined;
	#levelAbort: AbortController | undefined;
	#searchTimer: ReturnType<typeof setTimeout> | undefined;
	#searchAbort: AbortController | undefined;
	#restTimer: ReturnType<typeof setTimeout> | undefined;

	constructor(options: PaletteOptions = {}) {
		this.#options = options;
		this.variant = options.variant ?? 'dialog';
		this.#keymap = options.keymap;
		this.#navigate =
			options.navigate ??
			(options.keymap ? (href) => options.keymap!.navigate(href) : (href) => location.assign(href));
		this.#perSection = options.perSection ?? 50;
		this.#idlePerSection = options.idlePerSection ?? 8;
		this.#cache = new LruCache(options.cacheSize ?? 300);
	}

	// ---- What the view reads -------------------------------------------------------------

	/** The dialog is open. Bindable; set false, the palette starts over. */
	get open(): boolean {
		return this.#open;
	}
	set open(value: boolean) {
		if (value) this.show();
		else this.close();
	}

	/** What's typed. Bind the field to it; each change puts the cursor on the best match. */
	/** What the field shows: what's typed, a scope's character held in its chip instead. */
	get field(): string {
		return this.scope ? this.#query.slice(1) : this.#query;
	}
	set field(value: string) {
		this.query = this.scope ? this.#query.charAt(0) + value : value;
	}

	get query(): string {
		return this.#query;
	}
	set query(value: string) {
		if (value === this.#query) return;
		const before = this.#query.trim();
		this.#query = value;
		this.#active = null;
		if (value.trim() !== before) {
			if (this.level?.searched) this.#syncLevel();
			if (!this.level) this.#syncSearch();
		}
		this.#rest();
	}

	/** The levels open, outermost first: a chip for each. */
	readonly stack = $derived(this.#stack.map((f) => f.level));
	/** The level open, or null at the top. */
	readonly level = $derived(this.#stack.at(-1)?.level ?? null);

	/** The group a scope character typed first keeps the search to (`@` Nodes), at the top. */
	get scope(): string | null {
		return this.level ? null : (this.#options.scopes?.[this.#query.charAt(0)] ?? null);
	}
	/** What's searched for: what's typed, without a scope's character, trimmed. */
	get #text(): string {
		return (this.scope ? this.#query.slice(1) : this.#query).trim();
	}

	/** The rows show: the dialog or the bar is open, or the inline field is in use. */
	get visible(): boolean {
		if (this.variant !== 'inline') return this.#open;
		return !!this.#query || this.#stack.length > 0 || this.#expanded || this.#peek;
	}
	/** Inline, focused with nothing typed: only the first section shows. */
	get peeking(): boolean {
		return (
			this.variant === 'inline' &&
			this.#peek &&
			!this.#expanded &&
			!this.#query &&
			!this.#stack.length
		);
	}

	/** A level or a search is being read. */
	readonly loading = $derived(this.#levelLoading || this.#searching);
	/** The open level could not be read. */
	get failed(): boolean {
		return this.#failed;
	}
	/** 1 after going into a level, -1 after coming back: the way the list slides. */
	get direction(): 1 | -1 {
		return this.#direction;
	}
	/** An input level's way of applying, flipped by Tab (index into `level.input.ops`). */
	get op(): number {
		return this.#op;
	}
	/** An input level's way of applying, as shown beside the chips (`≥`). */
	readonly opLabel = $derived(this.level?.input?.ops[this.#op] ?? null);

	/**
	 * The sections to draw, matched and ordered, each capped. While the inline list folds it keeps
	 * the rows it last showed: ending the peek would otherwise swap in the whole list for the
	 * frames the height takes to close (a tall snap).
	 */
	readonly sections: PaletteSection[] = $derived.by(() => {
		if (this.variant === 'inline' && !this.visible) return this.#lastShown;
		this.#lastShown = this.#sectionsNow();
		return this.#lastShown;
	});
	#lastShown: PaletteSection[] = [];
	/** Every row drawn, in order. */
	readonly rows: PaletteRow[] = $derived(this.sections.flatMap((s) => s.rows));
	/**
	 * The row in the cursor, which Enter (and a checklist's Space and Tab) takes: the one the
	 * cursor was moved to, else the best match, or Create when the best is only a typo away.
	 */
	readonly activeRow: PaletteRow | null = $derived.by(() => {
		const held = this.rows.find((r) => r.key === this.#active && !r.item.disabled);
		if (held) return held;
		// A write is never Enter's default: a typo must not send it.
		const choices = this.rows.map((r) => ({
			label: r.item.label,
			keywords: r.item.keywords,
			disabled: r.item.disabled || r.item.write,
			create: r.item.create,
			answered: r.answered
		}));
		const best = enterDefault(this.#text, choices);
		return best ? this.rows[choices.indexOf(best)] : null;
	});
	/** Its key, for `aria-activedescendant` and the row's highlight. */
	readonly activeKey = $derived(this.activeRow?.key ?? null);

	get placeholder(): string {
		const level = this.level;
		if (level?.input) return level.input.placeholder;
		if (level) return level.placeholder ?? `${words().searchIn(level.label)}…`;
		return this.#options.placeholder ?? `${words().searchOrJump}…`;
	}
	/** The field's accessible name. */
	readonly label = $derived(this.level ? words().searchIn(this.level.label) : words().searchOrJump);
	/** Said in place of the rows when there are none (and nothing is loading). An input level
	 * takes a value, not a search: it has nothing to say. */
	readonly empty = $derived(
		this.loading || this.rows.length || this.level?.input
			? null
			: this.#failed
				? words().loadFailed
				: this.level
					? words().nothingHere
					: words().nothingMatches
	);

	/** What Enter does to the row in the cursor. */
	readonly primary: PaletteAction = $derived.by(() => {
		const enter = (label: string) => ({ label, keys: '↵' });
		if (this.level?.input) return enter(words().apply);
		const item = this.activeRow?.item;
		// A write in the cursor, or the only way on (Enter takes no write): ⌘ ↵ runs it.
		if (item?.write || (!item && this.rows.some((r) => r.item.write && !r.item.disabled)))
			return { label: words().run, keys: WRITE_KEYS };
		if (item?.create) return enter(words().create);
		if (this.level?.checklist) return enter(item?.checked ? words().untick : words().tick);
		if (item?.run) return enter(item.checked === undefined ? words().run : words().choose);
		return enter(words().open);
	});

	/** The one other key the row in the cursor answers to, if any. */
	readonly secondary: PaletteAction | null = $derived.by(() => {
		const input = this.level?.input;
		if (input)
			return input.ops.length > 1
				? { label: words().use(input.ops[(this.#op + 1) % input.ops.length]), keys: 'Tab' }
				: null;
		const item = this.activeRow?.item;
		if (item?.remove) return { label: item.removeLabel ?? words().remove, keys: '⌃ X' };
		if (this.level?.checklist) return { label: words().done, keys: 'Esc' };
		if (item?.level && (item.href || item.run)) return { label: words().lookInside, keys: 'Tab' };
		if (item && !this.level && this.#hasActions(item))
			return { label: words().actions, keys: '⌘ K' };
		return null;
	});

	/** Backspace goes up, inside a level. */
	readonly back: PaletteAction | null = $derived(
		this.#stack.length ? { label: words().back, keys: '⌫' } : null
	);

	// ---- Opening and closing -------------------------------------------------------------

	/** Opens the palette at the top, or inside `level` (Escape there closes). */
	show(level?: Level) {
		// Untracked, as `close`: a command, safe to give from an effect.
		untrack(() => {
			this.#reset();
			this.#open = true;
			if (level) {
				this.#stack = [{ level, from: null }];
				this.#started = true;
				level.opened?.();
				this.#syncLevel();
			}
			this.#rest();
		});
	}

	/**
	 * Closes the palette; it starts over at the top next time. The bar folds its rows away over
	 * 140ms: they stay as they were until it has, then the rest goes (a search stops at once).
	 */
	close() {
		untrack(() => {
			this.#open = false;
			if (this.variant !== 'bar') return this.#reset();
			this.#stopSearch();
			clearTimeout(this.#foldTimer);
			this.#foldTimer = setTimeout(() => {
				if (!this.#open) this.#reset();
			}, BAR_FOLD_MS);
		});
	}

	toggle() {
		if (this.#open) this.close();
		else this.show();
	}

	/**
	 * Adds rows to the top level; the function returned takes them away. One with the id of a
	 * source already there stands in for it until it is taken away (a page's Recent for the
	 * app's), and the one before comes back.
	 */
	source(source: PaletteSource): () => void {
		// Untracked: called from an effect, which must not rerun on the list it adds to.
		untrack(() => (this.#sources = [...this.#sources, source]));
		return () => {
			untrack(() => (this.#sources = this.#sources.filter((s) => s !== source)));
		};
	}

	/** Reads a level ahead of its opening (once the app is idle, say), unless it's kept. */
	prefetch(level: Level) {
		const load = level.load;
		const key = `${level.id}?`;
		if (!load || this.#cache.has(key) || this.#inFlight.has(key)) return;
		// Not aborted with the level: a read started is worth keeping.
		const read = load('', new AbortController().signal)
			.then((items) => {
				this.#cache.set(key, items);
				return items;
			})
			.finally(() => this.#inFlight.delete(key));
		read.catch(() => {});
		this.#inFlight.set(key, read);
	}

	// ---- Handlers the view passes on (bound: `onkeydown={palette.keydown}`) ------------------

	/**
	 * The field's keys. ↑ ↓ move the cursor; Enter chooses (ticks, in a checklist; applies, in an
	 * input level); Tab and → (at the field's end) go into the row's level; Backspace (on an empty
	 * field) and ← (at its start) go up; Escape clears what's typed, then goes up, then closes;
	 * ⌃ X removes the row's value (text selected in the field is cut instead); ⇧ ↵ opens the
	 * row in a new tab; ⌘ K lists what else the row does. True (and the default prevented) when
	 * the key was taken.
	 */
	keydown = (event: KeyboardEvent): boolean => {
		const handled = this.#key(event);
		if (handled) event.preventDefault();
		// ⌘ K taken for a row's actions must not reach the layer that closes the palette on it.
		if (handled && (event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k')
			event.stopPropagation();
		return handled;
	};

	/** Shows a capped section whole ("Show all"), until the palette closes. */
	showAll = (section: string) => {
		if (!this.#whole.includes(section)) this.#whole = [...this.#whole, section];
	};

	/** The pointer is over a row: the cursor follows. */
	hover = (row: PaletteRow) => {
		if (row.item.disabled || row.key === this.#active) return;
		this.#active = row.key;
		this.#rest();
	};

	/** Chooses a row (default the one in the cursor): goes, runs, ticks or opens its level. */
	choose = (row: PaletteRow | null = this.activeRow) => {
		if (!row || row.item.disabled) return;
		const item = row.item;
		if (item.toggle) {
			item.toggle();
			this.#active = row.key;
			return;
		}
		if (!item.run && !item.href) {
			this.enter(row);
			return;
		}
		if (item.run && item.stay) return item.run();
		this.#finish();
		if (item.run) item.run();
		else if (item.href) this.#navigate(item.href);
	};

	/** Inline: the field was focused; the first section peeks out under it. */
	peek = () => {
		if (this.variant === 'inline') this.#peek = true;
	};

	/** Inline: focus left the field and the list; it folds away and starts over, so no level or
	 * search is left floating over the page (reads in flight are aborted). */
	fold = () => {
		// The window losing focus (a switch to another app) blurs the field too: keep the search.
		if (typeof document !== 'undefined' && !document.hasFocus()) return;
		if (this.variant === 'inline') this.#reset();
	};

	// ---- Moving between levels -----------------------------------------------------------

	/** Opens the row's level in place (default the row in the cursor). False when it has none. */
	enter(row: PaletteRow | null = this.activeRow): boolean {
		const opens = row?.item.level;
		if (!row || !opens) return false;
		const next = opens();
		const typed = this.#text;
		this.#stopSearch();
		// A Top hit row is gone once the query is: the cursor comes back to it in its own group.
		const from = row.key.startsWith(`${TOP_HIT}/`) ? `${row.item.group}/${row.item.id}` : row.key;
		this.#stack = [...this.#stack, { level: next, from }];
		this.#direction = 1;
		this.#op = 0;
		this.#loaded = NO_ANSWER;
		this.#query = '';
		this.#active = null;
		next.opened?.();
		// Found by one of its rows' names ("logs" finds the run): the cursor starts on that row.
		// Otherwise on the value it holds now (a theme's current choice), as a picker opens.
		if (next.items && !next.checklist) {
			const items = next.items('');
			const now = items.find((item) => item.checked);
			this.#active =
				(typed ? bestKey(typed, items) : null) ?? (now ? `${now.group}/${now.id}` : null);
		}
		this.#syncLevel();
		this.#rest();
		return true;
	}

	/** Goes back to the level outside (or the top); the cursor lands on the row left. */
	up(): boolean {
		const left = this.#stack.at(-1);
		if (!left) return false;
		this.#stack = this.#stack.slice(0, -1);
		this.#direction = -1;
		this.#op = 0;
		this.#loaded = NO_ANSWER;
		this.#query = '';
		this.level?.refresh?.();
		this.#active = left.from;
		this.#syncLevel();
		this.#rest();
		return true;
	}

	/** Escape: clears what's typed, then goes up a level (a checklist too), then folds the inline
	 * list. False when there was nothing to undo (the dialog closes). */
	escape(): boolean {
		if (this.#query) this.query = '';
		else if (this.#stack.length === 1 && this.#started) return false;
		else if (this.#stack.length) this.up();
		else if (this.variant === 'inline' && (this.#expanded || this.#peek)) this.fold();
		else return false;
		return true;
	}

	// ---- Keys ----------------------------------------------------------------------------

	#key(event: KeyboardEvent): boolean {
		// A key choosing an IME's candidate (Zhuyin, Pinyin) is the field's, Enter and Escape too.
		if (event.isComposing || event.keyCode === 229) return false;
		const { key } = event;
		const field = event.target as Partial<HTMLInputElement> | null;
		const caret = typeof field?.selectionStart === 'number' ? field : null;
		const atEnd = caret ? caret.selectionStart === this.field.length : true;
		const atStart = caret
			? caret.selectionStart === 0 && caret.selectionEnd === 0
			: this.field === '';
		// Backspace on an empty field drops the scope: the search goes wide again.
		if (key === 'Backspace' && this.scope && !this.field && !event.repeat) {
			this.query = '';
			return true;
		}
		const level = this.level;
		// A folded inline list has no row to act on, whatever it last showed.
		const folded = !this.visible;

		// Ctrl+X on text selected in the field cuts it (Windows, Linux): the row's value stays.
		const selected = !!caret && caret.selectionStart !== caret.selectionEnd;
		if (event.ctrlKey && !event.metaKey && key.toLowerCase() === 'x' && !selected)
			return !folded && this.#remove();
		const meta = event.metaKey || event.ctrlKey;
		if (key === 'Enter' && folded) return false;
		// ⇧ ↵: the place in a new tab, this page left as it is. A row with no place (a run, a
		// checklist's tick) takes it as Enter.
		const href = this.activeRow?.item.href;
		if (key === 'Enter' && event.shiftKey && !meta && !level?.input && href) {
			this.#finish();
			this.#openNew(href);
			return true;
		}
		// ⌘ K on a row: what else it does, as a level (Open, Open in a new tab, its actions). Only
		// where the app offers row actions, and at the top level as the footer says: elsewhere ⌘ K
		// closes the palette, as it opened it.
		if (meta && key.toLowerCase() === 'k' && this.visible && !level) {
			const row = this.activeRow;
			if (!row || !this.#hasActions(row.item)) return false;
			const actions = this.#actionsOf(row.item);
			this.enter({ ...row, item: { ...row.item, level: () => actions } });
			// The cursor starts on Open, not on an action the search's words happen to name.
			this.#active = null;
			return true;
		}
		if (level?.input) {
			if (key === 'Tab' && level.input.ops.length > 1) {
				this.#op = (this.#op + 1) % level.input.ops.length;
				return true;
			}
			if (key === 'Enter' && this.#query.trim()) {
				// Applied, back to the list it came from, for the next one: not closed.
				if (level.input.apply(this.#query, this.#op) !== false) {
					if (this.#stack.length > 1) this.up();
					else this.#finish();
				}
				return true;
			}
		}
		if (level?.checklist) {
			const tick =
				key === 'Enter' || (key === ' ' && !this.#query) || (key === 'Tab' && !event.shiftKey);
			const target = this.activeRow;
			if (tick && target?.item.toggle) {
				target.item.toggle();
				// After a search, the next search starts, the cursor staying on the row ticked.
				this.query = '';
				this.#active = target.key;
				return true;
			}
		}
		const down = key === 'ArrowDown' || (event.ctrlKey && key === 'n');
		const upward = key === 'ArrowUp' || (event.ctrlKey && key === 'p');
		if (down && this.variant === 'inline' && (!this.visible || this.peeking)) {
			// From a peek, ↓ first opens the whole list; the cursor keeps its row.
			this.#expanded = true;
			return true;
		}
		if (down || upward) return this.#move(down ? 1 : -1);
		if (key === 'Enter' && (event.metaKey || event.ctrlKey)) {
			// The write in the cursor, or with no cursor the one the footer offers; on any other
			// row ⌘ ↵ is Enter: it never runs a write the user did not pick.
			const active = this.activeRow;
			const write = active
				? active.item.write && active
				: this.rows.find((r) => r.item.write && !r.item.disabled);
			if (write) {
				this.choose(write);
				return true;
			}
			if (!active) return false;
		}
		if (key === 'Enter') {
			// Enter on a write, or on no row at all, does nothing: ⌘ ↵ sends a write.
			if (!this.activeRow || this.activeRow.item.write) return !!this.activeRow;
			this.choose(this.activeRow);
			return true;
		}
		if ((key === 'Tab' && !event.shiftKey) || (key === 'ArrowRight' && atEnd)) {
			if (!this.visible) return false;
			// In the dialog and the bar, Tab stays whether or not the row opens. Inline, it goes on
			// to the page, and opens nothing from a peek: the list is only being glanced at.
			if (this.variant === 'inline' && this.peeking) return false;
			return this.enter() || (key === 'Tab' && this.variant !== 'inline');
		}
		const backspace = key === 'Backspace' && !this.#query && !event.repeat;
		if (this.#stack.length && (backspace || (key === 'ArrowLeft' && atStart))) return this.up();
		if (key === 'Escape') {
			if (!this.escape()) this.#finish();
			return true;
		}
		return false;
	}

	/** ⌘ K lists the row's actions: it has some, or the app gives rows theirs. */
	#hasActions(item: CommandItem): boolean {
		return !!item.actions || !!this.#options.rowActions;
	}

	#openNew(href: string) {
		if (this.#options.openInNewTab) this.#options.openInNewTab(href);
		else window.open(href, '_blank', 'noopener');
	}

	/** ⌘ K's level for a row: Open (or Run), Open in a new tab, then the row's and the app's. */
	#actionsOf(item: CommandItem): Level {
		const group = words().actions;
		const own: CommandItem[] = [];
		if (item.href) {
			const href = item.href;
			own.push(
				{
					id: 'open',
					label: words().open,
					group,
					icon: 'arrow-right',
					run: () => this.#navigate(href)
				},
				{
					id: 'new-tab',
					label: words().openNewTab,
					group,
					icon: 'arrow-up-right',
					keys: '⇧ ↵',
					run: () => this.#openNew(href)
				}
			);
		} else if (item.run)
			own.push({ ...item, id: 'run', label: words().run, group, level: undefined });
		const more = [...(item.actions?.() ?? []), ...(this.#options.rowActions?.(item) ?? [])];
		return {
			id: `actions:${item.group}/${item.id}`,
			label: item.label,
			items: () => [...own, ...more.map((a) => ({ ...a, group: a.group || group }))]
		};
	}

	#move(by: 1 | -1): boolean {
		const rows = this.rows.filter((r) => !r.item.disabled);
		if (!rows.length) return false;
		const at = rows.findIndex((r) => r.key === this.activeKey);
		const next = at < 0 ? (by > 0 ? 0 : rows.length - 1) : (at + by + rows.length) % rows.length;
		this.#active = rows[next].key;
		this.#rest();
		return true;
	}

	/** ⌃ X: the row's value goes (or the level's), the cursor keeping its place in the list. */
	#remove(): boolean {
		const row = this.activeRow;
		const remove = row?.item.remove ?? this.level?.clear;
		if (!remove) return false;
		const at = row ? this.rows.indexOf(row) : -1;
		remove();
		const after = this.rows;
		if (at >= 0 && after.length) this.#active = after[Math.min(at, after.length - 1)].key;
		return true;
	}

	// ---- The rows ------------------------------------------------------------------------

	#sectionsNow(): PaletteSection[] {
		const level = this.level;
		const q = this.#text;
		if (!level) {
			const scope = this.scope;
			const all = this.#rootCandidates(q).filter((c) => !scope || c.item.group === scope);
			if (!this.peeking) return this.#matched(all, true);
			const first = all[0]?.item.group;
			return this.#matched(
				all.filter((c) => c.item.group === first),
				true
			);
		}
		const plain = (items: CommandItem[], answered = false) =>
			items.map((item) => ({ item, boost: 1, answered }));
		// A value typed into an input level is not a search.
		if (level.input) return this.#sectioned(plain(level.items?.(q) ?? this.#loaded.items));
		if (level.items) return this.#matched(plain(level.items(q)), true);
		// A searched level comes in its source's order, its answer to what's typed taken whole. An
		// older answer is narrowed here while the next is on its way, so Enter never takes a row
		// that doesn't match.
		const answered = !!level.searched && this.#loaded.query === q;
		return this.#matched(plain(this.#loaded.items, answered), !level.searched);
	}

	/** The top level's rows: each source's, in order, with what its search last found. */
	#rootCandidates(q: string): Candidate[] {
		const sources = [...this.#allSources()].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
		return sources.flatMap((source) => {
			const boost = source.boost ?? 1;
			const found = q ? (this.#found[source.id] ?? NO_ANSWER) : NO_ANSWER;
			return [
				...(source.items?.(q) ?? []).map((item) => ({ item, boost })),
				...found.items.map((item) => ({ item, boost, answered: found.query === q }))
			];
		});
	}

	/** The app's sources, the keymap's places first. */
	#allSources(): PaletteSource[] {
		const keymap = this.#keymap;
		if (!keymap) return this.#inUse;
		const places: PaletteSource = {
			id: 'keymap:places',
			items: () =>
				keymap.places.map((p) => ({
					id: p.id,
					label: p.label,
					group: p.group ?? words().goTo,
					href: p.href,
					icon: p.icon,
					keywords: p.keywords,
					shortcut: p.id
				}))
		};
		return [places, ...this.#inUse];
	}

	/**
	 * The rows matching what's typed, scored by `searchScore` (or answered for it), best first
	 * within each section when `sort`, else in the order given. Sections keep the order their
	 * sources give, so the list never reshuffles between keys; when `sort` and more than one
	 * section matches, the best row of all is lifted above them as the Top hit. Create rows show
	 * only while something is typed, last in their section; a section of only Create rows comes
	 * last.
	 */
	#matched(candidates: Candidate[], sort: boolean): PaletteSection[] {
		const q = this.#text;
		if (!q) return this.#sectioned(candidates.filter((c) => !c.item.create));
		const scored = candidates
			.map((c) => ({
				...c,
				score: c.item.create
					? 0
					: Math.min(1, searchScore(q, c.item.label, c.item.keywords) * c.boost)
			}))
			.filter((c) => c.score > 0 || c.answered || c.item.create);
		// Rows that spell out what's typed hide those only scattered letters or a typo find
		// ("pts" is not Settings): the loose ones show only when nothing is spelled out.
		const sure = scored.filter(
			(c) => c.answered || c.item.create || spelledIn(q, c.item.label, c.item.keywords)
		);
		const kept = sure.some((c) => !c.item.create) ? sure : scored;
		const groups = groupBy(kept, (c) => c.item.group).map((rows) => {
			const found = rows.filter((c) => !c.item.create);
			if (sort) found.sort((a, b) => b.score - a.score);
			const createOnly = !found.length;
			return { createOnly, rows: [...found, ...rows.filter((c) => c.item.create)] };
		});
		groups.sort((a, b) => Number(a.createOnly) - Number(b.createOnly));
		const rows = groups.flatMap((g) => g.rows);
		if (!sort || groups.length < 2) return this.#sectioned(rows);
		// The best that Enter may take (a write never), first of equals in the list's order.
		let top: (typeof rows)[number] | null = null;
		for (const c of rows)
			if (!c.item.create && !c.item.write && !c.item.disabled && c.score > (top?.score ?? 0))
				top = c;
		if (!top) return this.#sectioned(rows);
		const lifted = { ...top, section: TOP_HIT };
		return this.#sectioned([lifted, ...rows.filter((c) => c !== top)]);
	}

	/** Rows under their headings, in the order given, each section capped. */
	#sectioned(candidates: Candidate[]): PaletteSection[] {
		return groupBy(candidates, (c) => c.section ?? c.item.group).map((group) => {
			const name = group[0].section ?? group[0].item.group;
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a local, never rendered
			const seen = new Map<string, number>();
			const rows = group.map(({ item, answered }): PaletteRow => {
				const base = `${name}/${item.id}`;
				const n = seen.get(base) ?? 0;
				seen.set(base, n + 1);
				const keys =
					item.keys ??
					(item.shortcut ? this.#keymap?.lookup(item.shortcut) : undefined) ??
					(item.write ? WRITE_KEYS : undefined);
				return { key: n ? `${base}#${n}` : base, item, keys, answered };
			});
			// The top level shows a few of each until something is typed, as Linear's does.
			const idle = !this.level && !this.#text;
			const cap = this.#whole.includes(name)
				? Infinity
				: idle
					? Math.min(this.#perSection, this.#idlePerSection)
					: this.#perSection;
			return { name, rows: rows.slice(0, cap), more: Math.max(0, rows.length - cap) };
		});
	}

	// ---- Reading -------------------------------------------------------------------------

	/**
	 * Reads the open level's rows: a level read before shows at once and is read again behind
	 * it; a search typed into a `searched` level is sent after a rest. Leaving aborts the read.
	 */
	#syncLevel() {
		clearTimeout(this.#levelTimer);
		this.#levelAbort?.abort();
		const level = this.level;
		const load = level?.load;
		if (!level || !load) {
			this.#levelLoading = false;
			this.#failed = false;
			return;
		}
		const q = level.searched ? this.#text : '';
		const key = `${level.id}?${q}`;
		const hit = this.#cache.get(key);
		if (hit) this.#loaded = { query: q, items: hit };
		this.#levelLoading = !hit;
		this.#failed = false;
		const abort = new AbortController();
		this.#levelAbort = abort;
		const read = () => {
			(this.#inFlight.get(key) ?? load(q, abort.signal))
				.then((items) => {
					if (abort.signal.aborted) return;
					this.#cache.set(key, items);
					this.#loaded = { query: q, items };
					this.#rest();
				})
				.catch(() => {
					if (abort.signal.aborted || hit) return;
					this.#loaded = NO_ANSWER;
					this.#failed = true;
				})
				.finally(() => {
					if (!abort.signal.aborted) this.#levelLoading = false;
				});
		};
		if (q && !hit) this.#levelTimer = setTimeout(read, REST_MS);
		else read();
	}

	/** Sends what's typed at the top level to the sources that search, after a rest. */
	#syncSearch() {
		this.#stopSearch();
		const q = this.#text;
		const sources = this.#inUse.filter((s) => s.search);
		if (this.level || !q || !sources.length) return;
		let missed = false;
		for (const source of sources) {
			const hit = this.#cache.get(`search:${source.id}?${q}`);
			if (hit) this.#found = { ...this.#found, [source.id]: { query: q, items: hit } };
			else missed = true;
		}
		const abort = new AbortController();
		this.#searchAbort = abort;
		this.#searching = missed;
		this.#searchTimer = setTimeout(
			() => {
				const reads = sources.map((source) =>
					source.search!(q, abort.signal).then((items) => {
						if (abort.signal.aborted) return;
						this.#cache.set(`search:${source.id}?${q}`, items);
						this.#found = { ...this.#found, [source.id]: { query: q, items } };
					})
				);
				void Promise.allSettled(reads).then(() => {
					if (abort.signal.aborted) return;
					this.#searching = false;
					this.#rest();
				});
			},
			missed ? REST_MS : 0
		);
	}

	#stopSearch() {
		clearTimeout(this.#searchTimer);
		this.#searchAbort?.abort();
		this.#searching = false;
	}

	/**
	 * After the cursor has rested on a row a moment, reads its level ahead, so Tab finds it
	 * there, and its place (`preload`), so Enter goes as fast as a click; running the cursor
	 * down the list reads nothing.
	 */
	#rest() {
		clearTimeout(this.#restTimer);
		this.#restTimer = setTimeout(() => {
			if (!this.visible) return;
			const item = this.activeRow?.item;
			const level = item?.level?.();
			if (level) this.prefetch(level);
			// Only this app's own places: `preloadData` rejects any other, and a read ahead that
			// fails is no matter (Enter reads it again).
			const href = item?.href;
			const preload = this.#options.preload;
			if (!href || !preload || !URL.canParse(href, location.href)) return;
			// eslint-disable-next-line svelte/prefer-svelte-reactivity -- read once, never rendered
			if (new URL(href, location.href).origin !== location.origin) return;
			// A preload that throws, at once or later, is caught alike.
			void Promise.resolve()
				.then(() => preload(href))
				.catch(() => {});
		}, REST_MS);
	}

	/** Done: a row was chosen, or Escape had nothing left to undo. */
	#finish() {
		if (this.variant === 'inline') this.#reset();
		else this.close();
		this.#options.onclose?.();
	}

	#reset() {
		clearTimeout(this.#foldTimer);
		clearTimeout(this.#levelTimer);
		clearTimeout(this.#restTimer);
		this.#levelAbort?.abort();
		this.#stopSearch();
		this.#stack = [];
		this.#loaded = NO_ANSWER;
		this.#found = {};
		this.#query = '';
		this.#active = null;
		this.#op = 0;
		this.#direction = 1;
		this.#whole = [];
		this.#started = false;
		this.#expanded = false;
		this.#peek = false;
		this.#failed = false;
		this.#levelLoading = false;
	}
}

/** The list cut into runs of the same key, in the order each key first appears. */
function groupBy<T>(list: T[], keyOf: (item: T) => string): T[][] {
	// eslint-disable-next-line svelte/prefer-svelte-reactivity -- a local, never rendered
	const groups = new Map<string, T[]>();
	for (const item of list) {
		const key = keyOf(item);
		const group = groups.get(key);
		if (group) group.push(item);
		else groups.set(key, [item]);
	}
	return [...groups.values()];
}

/** The key of the item best matching what was typed, if any matches. */
function bestKey(typed: string, items: CommandItem[]): string | null {
	let best: CommandItem | null = null;
	let top = 0;
	for (const item of items) {
		const score = searchScore(typed, item.label, item.keywords);
		if (score > top) [best, top] = [item, score];
	}
	return best ? `${best.group}/${best.id}` : null;
}

const [getContext, setContext, hasContext] = createContext<PaletteController>();

/** Makes the palette the one every component below reads (the root layout). */
export function setPalette(palette: PaletteController): PaletteController {
	return setContext(palette);
}

/** The palette the root layout set. Call it while a component initialises. */
export function getPalette(): PaletteController {
	if (!hasContext()) throw new Error('No palette: call setPalette(new PaletteController()) first');
	return getContext();
}
