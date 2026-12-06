/** A state colour from the tokens (`--state-running`, ...): what a bar or meter is reading. */
export type MeterState = 'running' | 'finished' | 'preempting' | 'failed' | 'idle';

/** How much of `max` `value` is, held between 0 and 1. Nothing of nothing is 0. */
export function share(value: number, max: number): number {
	if (!(max > 0) || !Number.isFinite(value)) return 0;
	return Math.min(1, Math.max(0, value / max));
}

/** A share as a whole percentage; a sliver above 0 reads `<1%`, one short of all `>99%`. */
export function percent(fraction: number): string {
	if (fraction > 0 && fraction < 0.01) return '<1%';
	if (fraction > 0.99 && fraction < 1) return '>99%';
	return `${Math.round(fraction * 100)}%`;
}

const plain = new Intl.NumberFormat('en', { maximumSignificantDigits: 4 });
const compact = new Intl.NumberFormat('en', { notation: 'compact', maximumSignificantDigits: 3 });

/** An amount as a meter writes it: four figures at most, compact from 10,000 (`12.3K`). */
export function amount(n: number): string {
	return Math.abs(n) >= 10_000 ? compact.format(n) : plain.format(n);
}
