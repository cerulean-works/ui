/**
 * Sample data for the chart pages, the same the TimeChart benchmark draws (`bench/data.ts`).
 */
import type { TimeChartSeries } from '@cerulean-works/ui';

/** mulberry32: a small seeded generator, so every load draws the same curves. */
function random(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * `runs` training-loss curves of `steps` steps, keyed by run name: each decays from about 2.5
 * towards its own floor at its own rate, with noise that shrinks as it learns and a rare spike.
 */
export function lossCurves(runs: string[], steps: number, seed = 15): TimeChartSeries[] {
	const next = random(seed);
	const x = Float64Array.from({ length: steps }, (_, i) => i);
	return runs.map((key, s) => {
		const floor = 0.4 + 0.15 * s + 0.1 * next();
		const rate = steps * (0.04 + 0.05 * next());
		const y = new Float32Array(steps);
		for (let i = 0; i < steps; i++) {
			const learnt = Math.exp(-i / rate);
			const noise = (next() + next() + next() - 1.5) * (0.04 + 0.2 * learnt);
			const spike = next() < 0.0005 ? 0.6 * next() : 0;
			y[i] = floor + 2.1 * learnt + noise + spike;
		}
		return { key, x, y };
	});
}

/** canopy's long Slurm fixture: GPUs allocated per class, a point a minute for two hours. */
const SLURM = [
	{
		key: 'h200',
		label: 'H200',
		capacity: 256,
		allocated: [
			176, 178, 180, 183, 185, 187, 189, 191, 193, 195, 197, 199, 201, 202, 204, 206, 207, 208, 210,
			211, 212, 213, 214, 214, 215, 215, 216, 216, 216, 216, 216, 216, 215, 215, 214, 213, 212, 211,
			210, 209, 208, 206, 205, 203, 202, 200, 198, 196, 194, 192, 190, 188, 186, 184, 182, 179, 177,
			175, 173, 171, 168, 166, 164, 162, 160, 158, 156, 154, 152, 150, 149, 147, 146, 144, 143, 142,
			141, 140, 139, 138, 137, 137, 136, 136, 136, 136, 136, 136, 137, 137, 138, 162, 163, 164, 165,
			166, 167, 169, 170, 172, 173, 175, 177, 179, 181, 183, 185, 187, 189, 191, 193, 195, 198, 200,
			202, 204, 206, 209, 211, 213
		]
	},
	{
		key: 'gb200',
		label: 'GB200',
		capacity: 72,
		allocated: [
			36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36,
			36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 36, 52, 52, 52, 52, 52, 52,
			52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52,
			52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 52, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64,
			64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64, 64,
			64, 64, 64, 64, 64
		]
	}
];

const START = Date.parse('2026-12-03T04:31:00.000Z');

/** The Slurm fixture as series on a time axis, each with its class's capacity. */
export const slurmUtilization = SLURM.map((s) => ({
	key: s.key,
	label: s.label,
	capacity: s.capacity,
	x: Float64Array.from(s.allocated, (_, i) => START + i * 60_000),
	y: Float64Array.from(s.allocated)
}));
