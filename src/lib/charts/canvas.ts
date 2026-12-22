/**
 * The series colours as values, for a canvas (which can't draw a `var()`) and for a colour that
 * is mixed in numbers or saved. The same as the `--series-*` tokens, light and dark; the spec
 * holds them to the stylesheet, so an app never keeps its own copy.
 */
export const SERIES_HEX = {
	light: [
		'#2a78d6',
		'#eb6834',
		'#1baf7a',
		'#eda100',
		'#e87ba4',
		'#008300',
		'#4a3aa7',
		'#e34948',
		'#0e8fa3',
		'#a5601f',
		'#4f63b8',
		'#748a00'
	],
	dark: [
		'#3d8be6',
		'#eb6834',
		'#1baf7a',
		'#eda100',
		'#e87ba4',
		'#2fa82f',
		'#8b7cf0',
		'#ec5f5e',
		'#14a3b8',
		'#b06d2c',
		'#5f74c9',
		'#8aa400'
	]
} as const;

/** `--series-other`, as a value. */
export const SERIES_OTHER_HEX = { light: '#8f949c', dark: '#6b7079' } as const;

/**
 * A slot's colour as a value: what `seriesColors().of()` gives as `var(--series-N)`. A slot past
 * the twelve (or none) is the other grey.
 */
export function seriesHex(slot: number | null, dark: boolean): string {
	const theme = dark ? 'dark' : 'light';
	return slot !== null && slot >= 1 && slot <= SERIES_HEX[theme].length
		? SERIES_HEX[theme][slot - 1]
		: SERIES_OTHER_HEX[theme];
}

/**
 * A heat cell's fill, from 0 (worst) to 1 (best): the finished state's green, faint to strong,
 * over the page. Null (unranked, or every value equal) is no fill. One formula for every heat
 * table, so a strong cell means the same everywhere.
 */
export function heatFill(t: number | null): string | undefined {
	if (t === null || !Number.isFinite(t)) return undefined;
	const share = Math.round(8 + 42 * Math.min(1, Math.max(0, t)));
	return `color-mix(in oklab, var(--state-finished) ${share}%, transparent)`;
}
