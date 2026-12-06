/** Scores how well a search matches an item: 0 hides it, higher sorts it earlier. */
export type PickerFilter = (search: string, label: string, keywords: string[]) => number;

/** What ordering and filtering need of an item. */
interface Listed {
	value: string;
	label: string;
	keywords?: string[];
}

/**
 * The list as the picker opens: the items chosen then (`pinned`) first, the rest after, each in
 * the caller's order. The picker keeps `pinned` from its opening, so an item toggled while it is
 * open stays where it is until it opens again (Linear's rule: the row under the pointer never
 * jumps away).
 */
export function pinnedFirst<T extends Listed>(items: readonly T[], pinned: ReadonlySet<string>) {
	return [
		...items.filter((item) => pinned.has(item.value)),
		...items.filter((item) => !pinned.has(item.value))
	];
}

/**
 * The items matching a search, best first; equal scores keep their order. An empty search
 * keeps every item, in order.
 */
export function filterItems<T extends Listed>(
	items: readonly T[],
	search: string,
	filter: PickerFilter
): T[] {
	const query = search.trim();
	if (!query) return [...items];
	return items
		.map((item, i) => ({ item, i, score: filter(query, item.label, item.keywords ?? []) }))
		.filter((scored) => scored.score > 0)
		.sort((a, b) => b.score - a.score || a.i - b.i)
		.map((scored) => scored.item);
}

/** Whether to offer "Create …" for a search: some text, and no item already labelled so. */
export function offersCreate(items: readonly Listed[], search: string): boolean {
	const query = search.trim().toLowerCase();
	return !!query && !items.some((item) => item.label.trim().toLowerCase() === query);
}
