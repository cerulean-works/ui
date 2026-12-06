/** A spark's paths in a 100 by 100 box, y downwards, for an SVG stretched over its element. */
export interface SparkGeometry {
	/** The line, one subpath per run of values between gaps. */
	line: string;
	/** The line's runs closed down to the bottom edge, for the wash under it. */
	area: string;
	/** The last point drawn, as percentages of the box. */
	end: [x: number, y: number] | null;
}

export interface SparkScale {
	/** The value at the bottom edge; unset, the least value drawn. */
	min?: number;
	/** The value at the top edge; unset, the greatest value drawn. */
	max?: number;
}

/**
 * Past this many values a spark keeps each column's least and greatest value, in the order they
 * came, so a spike between columns still shows. 240 is a column per pixel at a wide tile's size.
 */
export const SPARK_COLUMNS = 240;

type Point = [index: number, value: number] | null;

/**
 * The paths for `values`: missing and non-finite values are gaps, values outside `min` and `max`
 * are held at the edge, and the x axis spans only the stretch from the first value there to the
 * last (history that began this morning fills the width). A flat line sits mid-height.
 */
export function sparkGeometry(
	values: readonly (number | null | undefined)[],
	{ min, max }: SparkScale = {}
): SparkGeometry {
	const there = (v: number | null | undefined): v is number => v != null && Number.isFinite(v);
	const first = values.findIndex(there);
	if (first < 0) return { line: '', area: '', end: null };
	let last = values.length - 1;
	while (!there(values[last])) last--;
	const span = values.slice(first, last + 1);

	let lo = min ?? Infinity;
	let hi = max ?? -Infinity;
	for (const v of span) {
		if (!there(v)) continue;
		if (min == null) lo = Math.min(lo, v);
		if (max == null) hi = Math.max(hi, v);
	}
	if (hi <= lo) [lo, hi] = [lo - 0.5, lo + 0.5];

	const points: Point[] = [];
	if (span.length <= SPARK_COLUMNS) {
		span.forEach((v, i) => points.push(there(v) ? [i, v] : null));
	} else {
		for (let c = 0; c < SPARK_COLUMNS; c++) {
			const from = Math.floor((c * span.length) / SPARK_COLUMNS);
			const to = Math.floor(((c + 1) * span.length) / SPARK_COLUMNS);
			let least: Point = null;
			let most: Point = null;
			for (let i = from; i < to; i++) {
				const v = span[i];
				if (!there(v)) continue;
				if (!least || v < least[1]) least = [i, v];
				if (!most || v > most[1]) most = [i, v];
			}
			if (!least || !most) points.push(null);
			else if (least[0] === most[0]) points.push(least);
			else points.push(...(least[0] < most[0] ? [least, most] : [most, least]));
		}
	}

	const n = span.length;
	const x = (i: number) => (n > 1 ? (i / (n - 1)) * 100 : 50);
	const y = (v: number) => (1 - (Math.min(hi, Math.max(lo, v)) - lo) / (hi - lo)) * 100;
	const runs: [number, number][][] = [[]];
	for (const p of points) {
		if (p) runs.at(-1)!.push([x(p[0]), y(p[1])]);
		else if (runs.at(-1)!.length) runs.push([]);
	}

	const xy = ([a, b]: [number, number]) => `${round(a)},${round(b)}`;
	const line = runs.map((r) => 'M' + r.map(xy).join('L')).join('');
	const area = runs
		.filter((r) => r.length > 1)
		.map((r) => `M${round(r[0][0])},100L${r.map(xy).join('L')}L${round(r.at(-1)![0])},100Z`)
		.join('');
	return { line, area, end: runs.at(-1)!.at(-1) ?? null };
}

const round = (n: number) => Math.round(n * 100) / 100;
