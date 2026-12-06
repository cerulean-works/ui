<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';

	interface Props {
		/** The column's name, for the handle's label. */
		label: string;
		/** The width set by dragging, if any; the cell's drawn width otherwise. */
		width: number | undefined;
		/** The narrowest a drag or a key can make the column. */
		min: number;
		/** Every change while dragging or pressing an arrow key. */
		onresize: (px: number) => void;
		/** A double-click: the column goes back to its own width. */
		onreset: () => void;
	}

	let { label, width, min, onresize, onreset }: Props = $props();

	let dragging = $state(false);

	/** The column's width now: the one set, or the header cell's as drawn. */
	const current = (el: HTMLElement) =>
		width ?? Math.round(el.parentElement?.getBoundingClientRect().width ?? min);
	const clamp = (px: number) => Math.max(min, Math.round(px));

	function onpointerdown(e: PointerEvent) {
		if (e.button !== 0) return;
		// No text selection while dragging; the window follows the pointer past the handle.
		e.preventDefault();
		const x0 = e.clientX;
		const w0 = current(e.currentTarget as HTMLElement);
		dragging = true;
		const move = (ev: PointerEvent) => onresize(clamp(w0 + ev.clientX - x0));
		const up = () => {
			dragging = false;
			window.removeEventListener('pointermove', move);
			window.removeEventListener('pointerup', up);
			window.removeEventListener('pointercancel', up);
		};
		window.addEventListener('pointermove', move);
		window.addEventListener('pointerup', up);
		window.addEventListener('pointercancel', up);
	}

	function onkeydown(e: KeyboardEvent) {
		const by = { ArrowLeft: -16, ArrowRight: 16 }[e.key];
		if (!by) return;
		e.preventDefault();
		onresize(clamp(current(e.currentTarget as HTMLElement) + by));
	}
</script>

<!--
	Straddles the header cell's right edge: a 7px target with a 1px line that shows on hover,
	focus or while dragging. A focusable separator with a value is a widget in ARIA, which the
	a11y checks don't know.
-->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	role="separator"
	aria-orientation="vertical"
	aria-label="Resize {label}"
	aria-valuenow={width}
	aria-valuemin={min}
	tabindex="0"
	{@attach hint('Drag to resize, double-click to reset')}
	class="group/resize absolute inset-y-0 -right-1 z-2 w-[7px] cursor-col-resize touch-none outline-none"
	{onpointerdown}
	{onkeydown}
	ondblclick={onreset}
>
	<div
		class={[
			'absolute inset-y-1.5 left-[3px] w-px transition-colors',
			dragging
				? 'bg-ring'
				: 'bg-transparent group-hover/resize:bg-border group-focus-visible/resize:bg-ring'
		]}
	></div>
</div>
