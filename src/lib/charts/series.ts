/** How many series colours the tokens define (`--series-1` to `--series-12`). */
export const SERIES_SLOTS = 12;

/** The grey for every series past a chart's coloured few. */
export const SERIES_OTHER = 'var(--series-other)';

/** One chart's series colours: colour follows identity, not rank. */
export interface SeriesColors {
	/**
	 * The colour of `key`, as a CSS variable reference. The first time a key is asked for it takes
	 * the next free slot and keeps it for the chart's life, whatever comes and goes; once the 12
	 * slots are taken, later keys are `var(--series-other)` rather than repeating a colour. Given
	 * `top`, only the keys in it wear a colour; the rest are grey and take no slot.
	 */
	of(key: string, top?: readonly string[]): string;
}

/**
 * A fresh set of slots for one chart. Make one per chart and hand it to the chart and its
 * legend, so both draw a key in the same colour.
 *
 *   const colors = seriesColors();
 *   colors.of('loss');                 // 'var(--series-1)'
 *   colors.of('carol', ['ann', 'bo']); // 'var(--series-other)'
 */
export function seriesColors(): SeriesColors {
	const slots = new Map<string, number>();
	return {
		of(key, top) {
			if (top && !top.includes(key)) return SERIES_OTHER;
			let slot = slots.get(key);
			if (slot === undefined && slots.size < SERIES_SLOTS) slots.set(key, (slot = slots.size));
			return slot === undefined ? SERIES_OTHER : `var(--series-${slot + 1})`;
		}
	};
}
