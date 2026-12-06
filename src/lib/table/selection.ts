/**
 * A click on a row's checkbox. Plain, it toggles the row. With shift, every row from the last
 * one clicked (`anchor`, or the top when nothing was clicked yet) to this one takes this row's
 * new state. `keys` are the rows as listed; keys selected but not listed are kept.
 */
export function clickSelect(
	selected: readonly string[],
	keys: readonly string[],
	key: string,
	anchor: string | null,
	shift: boolean
): string[] {
	const out = new Set(selected);
	const on = !out.has(key);
	const to = keys.indexOf(key);
	const from = anchor === null ? 0 : keys.indexOf(anchor);
	const span =
		shift && from >= 0 && to >= 0 ? keys.slice(Math.min(from, to), Math.max(from, to) + 1) : [key];
	for (const k of span) {
		if (on) out.add(k);
		else out.delete(k);
	}
	return [...out];
}

/** The header's checkbox: every listed row, or none of them once all are checked. */
export function toggleAll(selected: readonly string[], keys: readonly string[]): string[] {
	const out = new Set(selected);
	const all = keys.length > 0 && keys.every((k) => out.has(k));
	for (const k of keys) {
		if (all) out.delete(k);
		else out.add(k);
	}
	return [...out];
}
