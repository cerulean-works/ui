import { SERIES_OTHER, type SeriesColors } from './series.js';

/** One part of a whole: a cost's line, a quota's holder. */
export interface Part {
	label: string;
	value: number;
	/** Its colour; unset, the chart's next series colour by label. */
	color?: string;
	/** The rest already summed by the source (a server's Other): grey, last, joined to the fold. */
	other?: boolean;
}

/** A part as a breakdown or stacked bar draws it. */
export interface ShownPart extends Part {
	color: string;
	/** Its share of the total, 0 to 1. */
	share: number;
	/** The parts folded into Other. */
	other?: boolean;
}

/** What the parts add up to: the ones a breakdown draws (above 0). */
export function partsSum(parts: readonly Part[]): number {
	return parts.reduce(
		(sum, p) => (Number.isFinite(p.value) && p.value > 0 ? sum + p.value : sum),
		0
	);
}

/** The label of the row the smallest parts fold into. */
export const OTHER = 'Other';

/**
 * The parts to draw, largest first: at most `max` rows, the smallest folded into one `Other`
 * row in the grey for the rest, last, with any part marked `other`. Parts of 0 or less (or not
 * a number) are left out. Colours come from `colors` by label, so a part keeps its colour
 * beside the chart it breaks down; shares are of `total`, default the parts' sum.
 */
export function shownParts(
	parts: readonly Part[],
	colors: SeriesColors,
	{ total, max = 5 }: { total?: number; max?: number } = {}
): ShownPart[] {
	const counted = parts.filter((p) => Number.isFinite(p.value) && p.value > 0);
	const kept = counted.filter((p) => !p.other).sort((a, b) => b.value - a.value);
	const given = counted.filter((p) => p.other).reduce((sum, p) => sum + p.value, 0);
	const whole = total ?? counted.reduce((sum, p) => sum + p.value, 0);
	const shareOf = (value: number) => (whole > 0 ? value / whole : 0);
	// Room for the Other row whenever there is one: given by the source, or folded here.
	const rows = given > 0 ? max - 1 : max;
	const fold = kept.length > rows;
	const top = fold ? kept.slice(0, Math.max(0, max - 1)) : kept;
	const shown: ShownPart[] = top.map((p) => ({
		...p,
		color: p.color ?? colors.of(p.label),
		share: shareOf(p.value)
	}));
	const value = given + kept.slice(top.length).reduce((sum, p) => sum + p.value, 0);
	if (value > 0) {
		shown.push({ label: OTHER, value, color: SERIES_OTHER, share: shareOf(value), other: true });
	}
	return shown;
}

/**
 * Whole percentages of `shares` (0 to 1) that add up as the shares do: largest remainder, so
 * parts of a whole read 100%, never 101%. A share above 0 that rounds to nothing reads `<1%`,
 * and nearly all beside one reads `>99%`.
 */
export function sharePercents(shares: readonly number[]): string[] {
	const exact = shares.map((s) => (Number.isFinite(s) && s > 0 ? s * 100 : 0));
	const floors = exact.map(Math.floor);
	let spare = Math.round(exact.reduce((a, b) => a + b, 0)) - floors.reduce((a, b) => a + b, 0);
	const order = exact
		.map((e, i) => i)
		.sort((a, b) => exact[b] - floors[b] - (exact[a] - floors[a]));
	for (const i of order) {
		if (spare <= 0) break;
		floors[i] += 1;
		spare -= 1;
	}
	const others = (i: number) => exact.some((e, j) => j !== i && e > 0);
	return floors.map((f, i) => {
		if (f === 0 && exact[i] > 0) return '<1%';
		// Nearly all, beside a sliver: never the whole.
		return f >= 100 && others(i) ? '>99%' : `${f}%`;
	});
}
