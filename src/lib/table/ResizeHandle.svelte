<script lang="ts">
	import { hint } from '../hint/hint.svelte.js';
	import { words } from '../words/index.js';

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
	/** The header cell's drawn width, read when the handle is focused or grabbed. */
	let drawn = $state<number>();

	const clamp = (px: number) => Math.max(min, Math.round(px));
	/** The column's width now, as drawn: the one set (held to `min`), else the cell's own. */
	function current(el: HTMLElement) {
		drawn = Math.round(el.parentElement?.getBoundingClientRect().width ?? min);
		return width === undefined ? drawn : clamp(width);
	}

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
	aria-label={words().resize(label)}
	aria-valuenow={width === undefined ? drawn : clamp(width)}
	aria-valuemin={min}
	tabindex="0"
	{@attach hint(words().resizeHint)}
	class="group/resize absolute inset-y-0 -right-1 z-2 w-[7px] cursor-col-resize touch-none outline-none"
	{onpointerdown}
	{onkeydown}
	ondblclick={onreset}
	onfocus={(e) => current(e.currentTarget)}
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
