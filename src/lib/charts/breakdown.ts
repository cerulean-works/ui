import { SERIES_OTHER, type SeriesColors } from './series.js';

/** One part of a whole: a cost's line, a quota's holder. */
export interface Part {
	label: string;
	value: number;
	/** Its colour; unset, the chart's next series colour by label. */
	color?: string;
}

/** A part as a breakdown or stacked bar draws it. */
export interface ShownPart extends Part {
	color: string;
	/** Its share of the total, 0 to 1. */
	share: number;
	/** The parts folded into Other. */
	other?: boolean;
}

/** The label of the row the smallest parts fold into. */
export const OTHER = 'Other';

/**
 * The parts to draw, largest first: at most `max` rows, the smallest folded into one `Other`
 * row in the grey for the rest. Parts of 0 or less (or not a number) are left out. Colours come
 * from `colors` by label, so a part keeps its colour beside the chart it breaks down; shares
 * are of `total`, default the parts' sum.
 */
export function shownParts(
	parts: readonly Part[],
	colors: SeriesColors,
	{ total, max = 5 }: { total?: number; max?: number } = {}
): ShownPart[] {
	const kept = parts
		.filter((p) => Number.isFinite(p.value) && p.value > 0)
		.sort((a, b) => b.value - a.value);
	const whole = total ?? kept.reduce((sum, p) => sum + p.value, 0);
	const shareOf = (value: number) => (whole > 0 ? value / whole : 0);
	const fold = kept.length > max;
	const top = fold ? kept.slice(0, Math.max(0, max - 1)) : kept;
	const shown: ShownPart[] = top.map((p) => ({
		...p,
		color: p.color ?? colors.of(p.label),
		share: shareOf(p.value)
	}));
	if (fold) {
		const value = kept.slice(top.length).reduce((sum, p) => sum + p.value, 0);
		shown.push({ label: OTHER, value, color: SERIES_OTHER, share: shareOf(value), other: true });
	}
	return shown;
}
