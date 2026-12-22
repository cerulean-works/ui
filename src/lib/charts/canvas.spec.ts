import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { SERIES_HEX, SERIES_OTHER_HEX, heatFill, seriesHex } from './canvas.js';

/** The `--series-*` values a block of the stylesheet sets. */
function declared(block: string): Record<string, string> {
	return Object.fromEntries(
		[...block.matchAll(/--(series-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]])
	);
}

describe('canvas colours', () => {
	it("are the stylesheet's series tokens, light and dark", () => {
		// Read from disk: the test build hands a stylesheet's ?raw back empty.
		const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');
		const at = tokens.indexOf('.dark {');
		const light = declared(tokens.slice(0, at));
		const dark = { ...light, ...declared(tokens.slice(at, tokens.indexOf('}', at))) };
		SERIES_HEX.light.forEach((hex, i) => expect(hex).toBe(light[`series-${i + 1}`]));
		SERIES_HEX.dark.forEach((hex, i) => expect(hex).toBe(dark[`series-${i + 1}`]));
		expect(SERIES_OTHER_HEX.light).toBe(light['series-other']);
		expect(SERIES_OTHER_HEX.dark).toBe(dark['series-other']);
	});

	it('give the other grey past the twelve slots', () => {
		expect(seriesHex(1, false)).toBe('#2a78d6');
		expect(seriesHex(13, true)).toBe(SERIES_OTHER_HEX.dark);
		expect(seriesHex(null, false)).toBe(SERIES_OTHER_HEX.light);
	});

	it('fill heat from faint to strong, and nothing for an unranked cell', () => {
		expect(heatFill(0)).toBe('color-mix(in oklab, var(--state-finished) 8%, transparent)');
		expect(heatFill(1)).toBe('color-mix(in oklab, var(--state-finished) 50%, transparent)');
		expect(heatFill(2)).toBe(heatFill(1));
		expect(heatFill(null)).toBeUndefined();
	});
});
