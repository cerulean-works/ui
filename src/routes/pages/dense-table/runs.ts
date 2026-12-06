/** About 200 made-up training runs for the dense table page, the same on every load. */
export type RunState = 'running' | 'queued' | 'finished' | 'failed' | 'preempted';

export interface Run {
	id: string;
	name: string;
	state: RunState;
	project: string;
	owner: string;
	gpus: number;
	/** Seconds; null while queued. */
	runtime: number | null;
	/** Last eval loss; null before the first eval. */
	loss: number | null;
	created: Date;
	tags: string[];
}

const MODELS = ['llama-3-8b', 'qwen2.5-7b', 'olmo-2-1b', 'mistral-7b', 'gemma-2-9b', 'phi-3-mini'];
const STAGES = ['sft', 'dpo', 'pretrain', 'eval', 'rm', 'kto'];
const PROJECTS = ['baselines', 'llama-3-8b-sft', 'qwen-evals', 'olmo-pretrain', 'reward-models'];
const OWNERS = ['harry', 'ak', 'wayne', 'mei', 'jun'];
const TAGS = ['ablation', 'long-context', 'fp8', 'sweep', 'baseline', 'zh-tw', 'lora'];
const STATES: RunState[] = [
	'finished',
	'finished',
	'finished',
	'running',
	'failed',
	'queued',
	'preempted'
];
const NOW = new Date('2026-12-07T09:00:00Z').getTime();

/** mulberry32: a small seeded generator, so the page draws the same runs every time. */
function seeded(seed: number) {
	return () => {
		seed = (seed + 0x6d2b79f5) | 0;
		let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
		t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

const random = seeded(15);
const pick = <T>(list: readonly T[]) => list[Math.floor(random() * list.length)];

export const runs: Run[] = Array.from({ length: 200 }, (_, i) => {
	const state = pick(STATES);
	const stage = pick(STAGES);
	const runtime = state === 'queued' ? null : Math.round(600 + random() * 72 * 3600);
	return {
		id: `run-${1000 + i}`,
		name: `${pick(MODELS)}-${stage}-${['lr3e-5', 'lr1e-5', 'beta0.1', 'seed3', 'r64', 'v2'][i % 6]}`,
		state,
		project: pick(PROJECTS),
		owner: pick(OWNERS),
		gpus: pick([1, 2, 4, 8, 8, 16, 32, 64]),
		runtime,
		loss: runtime === null || (state === 'failed' && random() < 0.5) ? null : 0.6 + random() * 1.8,
		created: new Date(NOW - Math.round(random() * 30 * 24 * 3600 * 1000)),
		tags: TAGS.filter(() => random() < 0.18)
	};
});
