/**
 * One clock for every relative time on the page. It ticks as often as the youngest time shown
 * needs: every 5 seconds while one is under a minute old, every 15 seconds under an hour, every
 * minute under a day, then hourly; with none shown it stops.
 */

/** The page's now, in milliseconds: read it in a template to be redrawn as it ticks. */
export const clock = $state({ now: Date.now() });

/** The times being shown, in milliseconds, each as often as it is shown. */
// eslint-disable-next-line svelte/prefer-svelte-reactivity -- counts, never rendered
const shownTimes = new Map<number, number>();
let timer: ReturnType<typeof setTimeout> | undefined;

/** How soon a time this far from now (ms) next reads differently, to the step it is read in. */
export function tickFor(age: number): number {
	const size = Math.abs(age);
	if (size < 60_000) return 5000;
	if (size < 3_600_000) return 15_000;
	if (size < 86_400_000) return 60_000;
	return 3_600_000;
}

function schedule() {
	clearTimeout(timer);
	if (!shownTimes.size) return;
	const now = Date.now();
	const next = Math.min(...[...shownTimes.keys()].map((ms) => tickFor(now - ms)));
	timer = setTimeout(() => {
		clock.now = Date.now();
		schedule();
	}, next);
}

/** Keeps the clock ticking for a time shown; the function returned lets it go. */
export function watch(ms: number): () => void {
	if (!Number.isFinite(ms)) return () => {};
	shownTimes.set(ms, (shownTimes.get(ms) ?? 0) + 1);
	clock.now = Date.now();
	schedule();
	return () => {
		const count = (shownTimes.get(ms) ?? 1) - 1;
		if (count) shownTimes.set(ms, count);
		else shownTimes.delete(ms);
		schedule();
	};
}
