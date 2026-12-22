/** A state colour from the tokens (`--state-running`, ...): what a bar or meter is reading. */
export type MeterState = 'running' | 'finished' | 'preempting' | 'failed' | 'idle';

/** How much of `max` `value` is, held between 0 and 1. Nothing of nothing is 0. */
export function share(value: number, max: number): number {
	if (!(max > 0) || !Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value / max));
}

export { amount, percent } from '../format/format.js';
