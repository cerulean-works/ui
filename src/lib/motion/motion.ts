import { flip } from 'svelte/animate';
import { cubicOut } from 'svelte/easing';
import type { AnimationConfig } from 'svelte/animate';
import type { TransitionConfig } from 'svelte/transition';

/**
 * The motion tokens of `tokens.css` in milliseconds, for scripts (Svelte transitions, the Web
 * Animations API). A spec keeps the two in step.
 */
export const MOTION = {
	fast: 120,
	base: 160,
	slow: 250,
	arrive: 420,
	data: 700,
	draw: 900
} as const;

/** `--motion-ease` and `--motion-ease-data` as CSS, for the Web Animations API. */
export const EASE = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
export const EASE_DATA = 'cubic-bezier(0.25, 0.8, 0.3, 1)';

/** Whether the viewer asked for less motion. Every scripted motion here checks it. */
export function reducedMotion(): boolean {
	return (
		typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches
	);
}

/** A box on the page, in px. */
export interface Rect {
	x: number;
	y: number;
	w: number;
	h: number;
}

/**
 * FLIP between two boxes: `el` already sits at `to`; it starts drawn at `from` and eases into
 * place (a tile growing into a full view, a re-pack). `null` when nothing moves.
 */
export function flipFrom(el: HTMLElement, from: Rect, to: Rect, duration = 400): Animation | null {
	if (reducedMotion() || !to.w || !to.h) return null;
	const dx = from.x - to.x;
	const dy = from.y - to.y;
	const sx = from.w / to.w;
	const sy = from.h / to.h;
	const moved =
		Math.abs(dx) >= 0.5 ||
		Math.abs(dy) >= 0.5 ||
		Math.abs(sx - 1) >= 1e-3 ||
		Math.abs(sy - 1) >= 1e-3;
	if (!moved) return null;
	return el.animate(
		[
			{ transformOrigin: '0 0', transform: `translate(${dx}px, ${dy}px) scale(${sx}, ${sy})` },
			{ transformOrigin: '0 0', transform: 'none' }
		],
		{ duration, easing: EASE }
	);
}

/**
 * Rows of a keyed `{#each}` slide to their new places when the order changes:
 * `animate:reorder`. 300ms on `cubicOut` unless told otherwise; none under reduced motion.
 */
export function reorder(
	node: Element,
	rects: { from: DOMRect; to: DOMRect },
	{ duration = 300, delay = 0 }: { duration?: number; delay?: number } = {}
): AnimationConfig {
	return flip(node, rects, {
		duration: reducedMotion() ? 0 : duration,
		delay,
		easing: cubicOut
	});
}

/**
 * Enter or exit that also opens or closes the element's space, so what is below it moves with
 * it instead of jumping: `transition:collapse`. Height, padding and margin ease with the
 * opacity, over `--motion-base` unless told otherwise.
 */
export function collapse(
	node: Element,
	{ duration = MOTION.base, delay = 0 }: { duration?: number; delay?: number } = {}
): TransitionConfig {
	const style = getComputedStyle(node);
	const sizes = {
		height: parseFloat(style.height),
		'padding-top': parseFloat(style.paddingTop),
		'padding-bottom': parseFloat(style.paddingBottom),
		'margin-top': parseFloat(style.marginTop),
		'margin-bottom': parseFloat(style.marginBottom)
	};
	const opacity = +style.opacity;
	return {
		duration: reducedMotion() ? 0 : duration,
		delay,
		easing: cubicOut,
		css: (t) =>
			'overflow: hidden;' +
			`opacity: ${t * opacity};` +
			Object.entries(sizes)
				.map(([property, px]) => `${property}: ${t * px}px;`)
				.join('')
	};
}

/**
 * Fades for one part of a swap (`Swap` stacks both in one cell): the new part comes in after
 * `delay`, the old leaves over `out`. Linear, as a crossfade reads best. None under reduced
 * motion.
 */
export function swapIn(
	_node: Element,
	{ duration = 350, delay = 150 }: { duration?: number; delay?: number } = {}
): TransitionConfig {
	const still = reducedMotion();
	return {
		duration: still ? 0 : duration,
		delay: still ? 0 : delay,
		css: (t) => `opacity: ${t}`
	};
}

/** The leaving half of `swapIn`. */
export function swapOut(
	_node: Element,
	{ duration = 200 }: { duration?: number } = {}
): TransitionConfig {
	return { duration: reducedMotion() ? 0 : duration, css: (t) => `opacity: ${t}` };
}

/**
 * Draws a line in along its length, from `from` (the share already drawn, 0 to 1) to its end,
 * over `--motion-draw`. Measured in the path's own units, so the SVG should draw in its box's
 * pixels: a stretched `viewBox` with a non-scaling stroke breaks the dash length in Chrome.
 * `null` under reduced motion or when there is nothing to draw.
 */
export function drawIn(
	path: SVGGeometryElement,
	{
		from = 0,
		duration = MOTION.draw,
		delay = 0
	}: { from?: number; duration?: number; delay?: number } = {}
): Animation | null {
	if (reducedMotion() || from >= 1) return null;
	const length = path.getTotalLength();
	if (!length) return null;
	const animation = path.animate(
		[
			{ strokeDasharray: `${length}`, strokeDashoffset: `${length * (1 - from)}` },
			{ strokeDasharray: `${length}`, strokeDashoffset: '0' }
		],
		{ duration, delay, easing: EASE_DATA, fill: 'backwards' }
	);
	return animation;
}
