/**
 * The benchmark's datasets. Every engine gets the same shape: one shared, sorted x array and a
 * Float32Array of y per series, with the y range fixed up front so no engine pays to rescale y
 * while panning (a TimeChart would; that cost is the same for every engine and left out here).
 */
import slurm from './fixtures/slurm-utilization.json';

export interface Dataset {
	name: string;
	x: Float64Array;
	ys: Float32Array[];
	yMin: number;
	yMax: number;
}

export const DATASETS = ['loss-8x250k', 'loss-8x10k', 'slurm-utilization'] as const;
export type DatasetName = (typeof DATASETS)[number];

/** mulberry32: a small seeded generator, so every run draws the same curves. */
function random(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

/**
 * `series` loss curves of `steps` steps: each decays from about 2.5 towards its own floor at its
 * own rate, with noise that shrinks as it learns and a rare spike, as a training run logs.
 */
export function lossCurves(series: number, steps: number, seed = 15): Dataset {
	const next = random(seed);
	const x = new Float64Array(steps);
	for (let i = 0; i < steps; i++) x[i] = i;
	const ys: Float32Array[] = [];
	let yMin = Infinity;
	let yMax = -Infinity;
	for (let s = 0; s < series; s++) {
		const floor = 0.4 + 0.15 * s + 0.1 * next();
		const rate = steps * (0.04 + 0.05 * next());
		const y = new Float32Array(steps);
		for (let i = 0; i < steps; i++) {
			const learnt = Math.exp(-i / rate);
			const noise = (next() + next() + next() - 1.5) * (0.04 + 0.2 * learnt);
			const spike = next() < 0.0005 ? 0.6 * next() : 0;
			y[i] = floor + 2.1 * learnt + noise + spike;
			yMin = Math.min(yMin, y[i]);
			yMax = Math.max(yMax, y[i]);
		}
		ys.push(y);
	}
	return { name: `loss-${series}x${steps}`, x, ys, yMin, yMax };
}

/** canopy's long Slurm fixture: GPUs allocated per GPU class, a point a minute for two hours. */
export function slurmUtilization(): Dataset {
	const times = slurm.series[0].points.map((p) => Date.parse(p.t) / 1000);
	const x = Float64Array.from(times);
	const ys = slurm.series.map((s) => Float32Array.from(s.points, (p) => p.allocated));
	const capacity = Math.max(...slurm.series.map((s) => s.capacity));
	return { name: 'slurm-utilization', x, ys, yMin: 0, yMax: capacity };
}

export function dataset(name: DatasetName): Dataset {
	if (name === 'loss-8x250k') return lossCurves(8, 250_000);
	if (name === 'loss-8x10k') return lossCurves(8, 10_000);
	return slurmUtilization();
}

/**
 * The scripted pan and zoom: 120 visible x ranges, one per frame. 40 steps zoom in from the
 * whole range to 2% of it around 60%, 40 pan right by half a percent of the range a step, 40
 * zoom back out to the whole range, so frames at every zoom level are measured.
 */
export function panZoomSteps(x: Float64Array): [number, number][] {
	const lo = x[0];
	const span = x[x.length - 1] - lo;
	const steps: [number, number][] = [];
	const at = (centre: number, width: number): [number, number] => [
		lo + span * (centre - width / 2),
		lo + span * (centre + width / 2)
	];
	for (let i = 1; i <= 40; i++) {
		const width = Math.pow(0.02, i / 40);
		steps.push(at(0.5 + 0.1 * (i / 40), width));
	}
	for (let i = 1; i <= 40; i++) steps.push(at(0.6 + 0.005 * i, 0.02));
	for (let i = 1; i <= 40; i++) {
		const width = 0.02 * Math.pow(50, i / 40);
		steps.push(at(0.8 - 0.3 * (i / 40), width));
	}
	return steps;
}
