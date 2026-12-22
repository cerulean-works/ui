import { PROGRESS_DELAY } from '../progress/NavigationProgress.svelte';

/**
 * Whether a wait has run past `delay` (default 400 ms, as NavigationProgress waits): a quick
 * load shows nothing, a slow one its placeholder. Read `late.current` while `waiting` is true.
 *
 *   const late = new Late(() => loading);
 *   {#if late.current}<Skeleton />{/if}
 */
export class Late {
	current = $state(false);

	constructor(waiting: () => boolean, delay = PROGRESS_DELAY) {
		$effect(() => {
			if (!waiting()) {
				this.current = false;
				return;
			}
			const timer = setTimeout(() => (this.current = true), delay);
			return () => clearTimeout(timer);
		});
	}
}
