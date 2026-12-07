import { describe, expect, it } from 'vitest';
import { stripsOf } from './lines.js';
import { lineTransform } from './plot.js';
import { MAX_ZOOM } from './view.js';

/** Where the GPU puts each point of `strip` across a plot `width` device pixels wide. */
function placed(points: Float32Array, scale: number, offset: number, width: number) {
	const f = Math.fround;
	const out: number[] = [];
	for (let i = 0; i < points.length; i += 2) {
		const clip = f(f(points[i] * f(scale)) + f(offset));
		out.push(((clip + 1) / 2) * width);
	}
	return out;
}

describe('lineTransform', () => {
	it('places points within a tenth of a device pixel at the deepest zoom, far from zero', () => {
		const width = 3600;
		for (const [first, full] of [
			[Date.UTC(2026, 11, 7), 7 * 86_400_000],
			[0, 16_000_000]
		]) {
			const n = 4096;
			const x = Float64Array.from({ length: n }, (_, i) => first + (full * i) / (n - 1));
			// The last strip of a series cut into pieces, as a zoomed-in frame draws it.
			const [strip] = stripsOf(x.subarray(n - 64), new Float64Array(64), { series: 0 });
			const span = full / MAX_ZOOM;
			const frame = { x0: first + full - span, x1: first + full, y0: 0, y1: 1, pen: [] };
			const [[sx], [ox]] = lineTransform(strip, frame);
			const at = placed(strip.points, sx, ox, width);
			for (let i = 0; i < at.length; i++) {
				const exact = ((x[n - 64 + i] - frame.x0) / span) * width;
				expect(Math.abs(at[i] - exact)).toBeLessThan(0.1);
			}
		}
	});
});
