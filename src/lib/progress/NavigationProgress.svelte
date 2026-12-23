<script lang="ts" module>
	export interface NavigationProgressProps {
		/** A page is loading: `navigating.to !== null` from `$app/state` in SvelteKit. */
		loading: boolean;
		/** How long a load runs before the mark shows, in ms (default 400). */
		delay?: number;
	}

	/** A load shorter than this shows nothing: Linear waits 500ms, a quick click never flashes. */
	export const PROGRESS_DELAY = 400;
</script>

<script lang="ts">
	import { MOTION } from '../motion/motion.js';
	import { words } from '../words/index.js';

	/**
	 * A thin bar across the top of the window while a page loads, shown only once the load has
	 * run past `delay`: a choice in the palette or the sidebar that is still waiting on data says
	 * so instead of looking ignored. Assistive tech hears it as a progress bar while it shows.
	 *
	 *   <NavigationProgress loading={navigating.to !== null} />
	 */
	let { loading, delay = PROGRESS_DELAY }: NavigationProgressProps = $props();

	/** How often the bar creeps forward while the page loads. */
	const TRICKLE = 250;

	let progress = $state(0);
	let visible = $state(false);
	let hide: ReturnType<typeof setTimeout> | undefined;

	$effect(() => {
		if (!loading) return;
		let trickle: ReturnType<typeof setInterval> | undefined;
		const start = setTimeout(() => {
			clearTimeout(hide);
			visible = true;
			progress = 0.1;
			// Ease toward 90% without reaching it: the real end comes when the page arrives.
			trickle = setInterval(() => (progress += (0.9 - progress) * 0.12), TRICKLE);
		}, delay);
		return () => {
			clearTimeout(start);
			clearInterval(trickle);
			if (!visible) return;
			progress = 1;
			hide = setTimeout(() => {
				visible = false;
				// Reset after the fade, so the bar doesn't visibly shrink back.
				hide = setTimeout(() => (progress = 0), MOTION.base);
			}, MOTION.base);
		};
	});
</script>

<div
	class={[
		'pointer-events-none fixed inset-x-0 top-0 z-[100] h-0.5 transition-opacity',
		visible ? 'opacity-100' : 'opacity-0'
	]}
	role={visible ? 'progressbar' : undefined}
	aria-label={visible ? words().loadingPage : undefined}
	aria-valuemin={visible ? 0 : undefined}
	aria-valuemax={visible ? 100 : undefined}
	aria-valuenow={visible ? Math.round(progress * 100) : undefined}
	aria-hidden={!visible}
>
	<div
		class="h-full origin-left bg-primary transition-transform motion-reduce:transition-none"
		style:transform="scaleX({progress})"
	></div>
</div>
