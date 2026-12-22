/**
 * How a typed search matches a name, in the palette and any list searched the same way: each
 * word on its own and in any order, `-`, `_`, `.`, `/` and spaces ignored inside a word
 * ("bankeval" finds "bank-eval"), a quoted "exact phrase" kept whole, and a typo or two forgiven
 * ("bnak" finds "bank"). A server-side search builds its filter from `parseSearch`, `spaces`
 * and `compact`, so both read what's typed the same way.
 */
import { computeCommandScore } from 'bits-ui';

/** What's typed: its quoted phrases and its other words, lower case. */
export interface SearchTerms {
	phrases: string[];
	words: string[];
}

const SEPARATORS = /[-_.\s/]+/g;

export function parseSearch(search: string): SearchTerms {
	const phrases: string[] = [];
	// An unclosed quote takes the rest as its phrase, so typing one in doesn't flicker.
	const rest = search.replace(/"([^"]*)("|$)/g, (_, phrase: string) => {
		if (phrase.trim()) phrases.push(phrase.trim().toLowerCase());
		return ' ';
	});
	const words = rest.toLowerCase().split(/\s+/).filter(Boolean);
	return { phrases, words };
}

/** Text with each run of separators one space: "Bank-eval_v2" is "bank eval v2". */
export const spaces = (text: string) => text.toLowerCase().replace(SEPARATORS, ' ').trim();

/** Text without its separators: "Bank-eval_v2" is "bankevalv2". */
export const compact = (text: string) => text.toLowerCase().replace(SEPARATORS, '');

/** At most `max` edits apart (insert, delete, change, swap two neighbours). */
export function near(a: string, b: string, max: number): boolean {
	if (Math.abs(a.length - b.length) > max) return false;
	const rows: number[][] = [];
	for (let i = 0; i <= a.length; i++) {
		rows.push([i]);
		for (let j = 1; j <= b.length; j++) {
			if (i === 0) {
				rows[0].push(j);
				continue;
			}
			const cost = a[i - 1] === b[j - 1] ? 0 : 1;
			let best = Math.min(rows[i - 1][j] + 1, rows[i][j - 1] + 1, rows[i - 1][j - 1] + cost);
			if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
				best = Math.min(best, rows[i - 2][j - 2] + 1);
			rows[i].push(best);
		}
		if (Math.min(...rows[i]) > max) return false;
	}
	return rows[a.length][b.length] <= max;
}

/** How many typos a word of this length may have: none under 4 letters. */
const typos = (word: string) => (word.length >= 8 ? 2 : word.length >= 4 ? 1 : 0);

/**
 * Keywords are cut to this many characters before scoring. A keyword is a name a row is also
 * known by; a long one is prose (a description), and the scorer's cost grows with its length:
 * one 8,800-character description cost Flock's palette up to half a second a key.
 */
export const KEYWORD_MAX = 200;

/**
 * A row found by its label scores at least this much, so it ranks above every row found only by
 * a keyword or a typo; those score below it.
 */
const LABEL_FLOOR = 0.5;

/** One typed word against a row: 0 when it doesn't match. Typos only when `forgive`. */
function wordScore(
	word: string,
	label: string,
	keywords: string[],
	text: string,
	forgive: boolean
): number {
	const fuzzy = computeCommandScore(label, word, keywords);
	if (fuzzy > 0) return fuzzy;
	const bare = compact(word);
	if (bare && compact(text).includes(bare)) return 0.85;
	const max = forgive ? typos(bare) : 0;
	if (!max) return 0;
	// A typo'd word matches a word of the row, or the start of one ("bnak" → "bank-eval").
	for (const part of text.toLowerCase().split(SEPARATORS)) {
		if (near(bare, part, max) || near(bare, part.slice(0, bare.length), max)) return 0.25;
	}
	return 0;
}

/** What's typed against a label and keywords, 0 to 1: the score `searchScore` tiers. */
function matchScore(
	search: string,
	{ phrases, words }: SearchTerms,
	label: string,
	keywords: string[],
	forgive: boolean
): number {
	const text = [label, ...keywords].join(' ');
	if (!phrases.length) {
		const whole = computeCommandScore(label, search.trim(), keywords);
		if (whole > 0) return whole;
	}
	// A phrase keeps its words together and in order; separators count as spaces.
	const spaced = ` ${spaces(text)} `;
	if (!phrases.every((p) => spaced.includes(spaces(p)))) return 0;
	const each = words.map((w) => wordScore(w, label, keywords, text, forgive));
	if (each.some((s) => s === 0)) return 0;
	if (!each.length) return 0.9;
	return (
		0.9 *
		Math.pow(
			each.reduce((a, s) => a * s, 1),
			1 / each.length
		)
	);
}

/**
 * A row's score for what's typed, 0 to 1 (0: hidden). The label is scored first and alone: a
 * row it finds without a typo scores 0.5 to 1 and its keywords are never read. Otherwise the
 * label and keywords (each cut to `KEYWORD_MAX`) are scored together, typos forgiven, at 0 to
 * 0.5. Within a tier, typed in the row's own order scores as bits-ui's command score does; any
 * other order a little lower; typos lowest.
 */
export function searchScore(search: string, label: string, keywords: string[] = []): number {
	const terms = parseSearch(search);
	if (!terms.phrases.length && !terms.words.length) return 1;
	const byLabel = matchScore(search, terms, label, [], false);
	if (byLabel > 0) return LABEL_FLOOR + (1 - LABEL_FLOOR) * byLabel;
	const cut = keywords.map((k) => (k.length > KEYWORD_MAX ? k.slice(0, KEYWORD_MAX) : k));
	return LABEL_FLOOR * matchScore(search, terms, label, cut, true);
}

/**
 * Whether each word typed is spelled out in the name or one of its keywords, separators
 * ignored ("bankeval" is in "bank-eval"): a sure match, unlike one only a typo or a few letters
 * scattered through the name away ("bnak", "gpu2" for "gpu-node-2"). Keywords are cut to
 * `KEYWORD_MAX`, as for the score.
 */
export function spelledIn(search: string, label: string, keywords: string[] = []): boolean {
	const { phrases, words } = parseSearch(search);
	const names = [label, ...keywords.map((k) => k.slice(0, KEYWORD_MAX))].map(compact);
	return [...phrases, ...words].every((typed) =>
		names.some((name) => name.includes(compact(typed)))
	);
}

/** A row as `enterDefault` reads it. */
export interface Choice {
	label: string;
	keywords?: string[];
	disabled?: boolean;
	/** Makes what was typed. */
	create?: boolean;
	/** Found by a search for exactly what's typed: a sure match, spelled out or not. */
	answered?: boolean;
}

/**
 * The row Enter takes before the cursor is moved, of rows listed best match first: the best
 * that can be chosen, unless what's typed isn't spelled out in it (see `spelledIn`) and a
 * Create row is offered. Then Create: a new name typed, Enter makes it. The palette and the
 * picker both start their cursor here.
 */
export function enterDefault<T extends Choice>(search: string, rows: readonly T[]): T | null {
	const open = rows.filter((row) => !row.disabled);
	const best = open.find((row) => !row.create);
	const create = open.find((row) => row.create);
	const sure = best && (best.answered || spelledIn(search, best.label, best.keywords));
	if (best && (!create || sure)) return best;
	return create ?? null;
}
