/** A table's sort: the column sorted on, and whether it runs high to low. */
export interface DataTableSort {
	id: string;
	desc: boolean;
}

const collator = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });

/** Missing values: they sort after every value, whichever way the column runs. */
const missing = (v: unknown) =>
	v === null ||
	v === undefined ||
	v === '' ||
	(typeof v === 'number' && Number.isNaN(v)) ||
	(v instanceof Date && Number.isNaN(v.getTime()));

/** Dates and booleans compare as numbers; strings naturally (`run-2` before `run-10`). */
function compareValues(a: unknown, b: unknown): number {
	const x = a instanceof Date ? a.getTime() : typeof a === 'boolean' ? Number(a) : a;
	const y = b instanceof Date ? b.getTime() : typeof b === 'boolean' ? Number(b) : b;
	if (typeof x === 'number' && typeof y === 'number') return x - y;
	if (typeof x === 'bigint' && typeof y === 'bigint') return x < y ? -1 : x > y ? 1 : 0;
	return collator.compare(String(x), String(y));
}

/**
 * The rows ordered by `value`, low to high or (`desc`) high to low: numbers by size, dates by
 * time, strings naturally and case-insensitively. Missing values (null, undefined, empty text,
 * NaN, an invalid date) come last in both directions. Stable, and the input is left as it was.
 */
export function sortRows<Row>(
	rows: readonly Row[],
	value: (row: Row) => unknown,
	desc = false
): Row[] {
	const keyed = rows.map((row, i) => ({ row, i, v: value(row) }));
	keyed.sort((a, b) => {
		const [gapA, gapB] = [missing(a.v), missing(b.v)];
		if (gapA || gapB) return gapA === gapB ? a.i - b.i : gapA ? 1 : -1;
		const c = compareValues(a.v, b.v);
		return (desc ? -c : c) || a.i - b.i;
	});
	return keyed.map((k) => k.row);
}

/**
 * A click on a column's header: its first way (high to low for right-aligned figures, A to Z
 * otherwise), then the other way, then unsorted. Another column starts over.
 */
export function nextSort(
	sort: DataTableSort | null,
	id: string,
	descFirst: boolean
): DataTableSort | null {
	if (sort?.id !== id) return { id, desc: descFirst };
	return sort.desc === descFirst ? { id, desc: !descFirst } : null;
}
