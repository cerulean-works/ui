<script lang="ts" module>
	import type { SeriesColors } from '../series.js';
	import type { XKind } from './axes.js';
	import type { XRange } from './view.js';

	export interface TimeChartSeries {
		/** Who the line is; its colour follows the key. */
		key: string;
		/** Its name in the readout. Default `key`. */
		label?: string;
		/** Each point's x, ascending: ms since the epoch, or steps. */
		x: ArrayLike<number>;
		/** Each point's y; NaN is a gap. */
		y: ArrayLike<number>;
	}

	export interface TimeChartY {
		/** A log10 axis; values at or under zero are gaps. */
		log?: boolean;
		/** The value at the bottom edge; unset, fitted to what is in view. */
		min?: number;
		/** The value at the top edge (a capacity); unset, fitted to what is in view. */
		max?: number;
		/** Written after readout values: `%`, `GPUs`. */
		unit?: string;
		/** Writes ticks and readout values instead of the default (and without `unit`). */
		format?: (value: number) => string;
	}

	/** The x range in view, in the units of x. */
	export type TimeChartRange = XRange;

	export interface TimeChartProps {
		/** The lines. Pass typed arrays, or `$state.raw`, for large series. */
		series: readonly TimeChartSeries[];
		/** What x is: `time` (ms since the epoch, ticks on the clock) or `step`. Default `time`. */
		x?: XKind;
		/** The y axis: log, fixed ends, unit and format. Default linear, fitted to the view. */
		y?: TimeChartY;
		/** The x range in view, `null` for all of it. Pan and zoom write it. */
		range?: TimeChartRange | null;
		/** The chart's colours; share one with its `Legend`. Default one per chart. */
		colors?: SeriesColors;
		/** The accessible name: what the chart shows. */
		label: string;
		/** Size it here; default `h-60 w-full`. */
		class?: string;
	}
</script>

<script lang="ts">
	import { onMount } from 'svelte';
	import { on } from 'svelte/events';
	import { cn } from '../../utils/index.js';
	import { seriesColors } from '../series.js';
	import {
		formatLogTick,
		formatNumber,
		numberFormat,
		formatTick,
		formatX,
		formatXTick,
		xTicks,
		yTicks
	} from './axes.js';
	import { resolveColors, type Rgba } from './colors.js';
	import {
		Extents,
		layersOf,
		levelCount,
		levelFor,
		lowerBound,
		penOffsets,
		stripsOf,
		thin
	} from './lines.js';
	import { LinePlot } from './plot.js';
	import { fitRows, readAt, readoutSide, snapX } from './readout.js';
	import { clampRange, extentOf, panBy, rangeOf, yDomain, zoomAt } from './view.js';

	let {
		series,
		x: kind = 'time',
		y = {},
		range = $bindable(null),
		colors = seriesColors(),
		label,
		class: className
	}: TimeChartProps = $props();

	/** Room around the plot, in CSS pixels: the x labels under it, half a label past its right. */
	const TOP = 8;
	const RIGHT = 16;
	const BOTTOM = 22;
	/** Width of a tick label's character at `text-micro`, tabular figures. */
	const CHAR = 6.2;
	/** Readout rows: a row's height and the header and padding around them. */
	const ROW = 16;
	const CHROME = 30;

	const id = $props.id();
	let root: HTMLDivElement;
	let canvas: HTMLCanvasElement;
	let probe: HTMLSpanElement;
	let size = $state({ width: 0, height: 0, dpr: 1 });
	/** The pointer's x across the plot, in CSS pixels; null when it is elsewhere. */
	let pointer = $state<number | null>(null);
	let drag = $state.raw<{ from: number; view: XRange } | null>(null);
	/** Bumped when the page's theme or accent changes, so colours resolve again. */
	let theme = $state(0);

	/** The series as drawn: on a log axis y is log10, with gaps where values are not positive. */
	const lines = $derived(
		series.map((s) => {
			const drawn = y.log ? Float32Array.from(s.y, (v) => (v > 0 ? Math.log10(v) : NaN)) : s.y;
			return { x: s.x, y: drawn, extents: new Extents(drawn) };
		})
	);
	const bounds = $derived(extentOf(series) ?? { x0: 0, x1: 1 });
	const view = $derived(range ? clampRange(range, bounds) : bounds);
	const span = $derived(view.x1 - view.x0);

	const domain = $derived.by(() => {
		let lo = Infinity;
		let hi = -Infinity;
		for (const l of lines) {
			// One point past each edge, so the segments crossing them fit too.
			const [a, b] = l.extents.of(lowerBound(l.x, view.x0) - 1, lowerBound(l.x, view.x1));
			lo = Math.min(lo, a);
			hi = Math.max(hi, b);
		}
		const fix = (v: number | undefined) => (v != null && y.log ? Math.log10(v) : v);
		return yDomain(lo, hi, { min: fix(y.min), max: fix(y.max) });
	});

	const yAxis = $derived.by(() => {
		const ticks = yTicks(domain[0], domain[1], !!y.log, Math.max(2, Math.round(size.height / 48)));
		const text = (v: number) =>
			y.format
				? y.format(y.log ? 10 ** v : v)
				: y.log
					? formatLogTick(v, ticks.step)
					: formatTick(v, ticks.step);
		return ticks.values.map((v) => ({ v, text: text(v) }));
	});
	/** The plot's box in the chart, left of it the y labels, rounded so it rarely moves. */
	const area = $derived.by(() => {
		const longest = Math.max(1, ...yAxis.map((tick) => tick.text.length));
		const left = Math.max(24, Math.ceil((longest * CHAR + 10) / 8) * 8);
		return {
			left,
			top: TOP,
			width: Math.max(0, size.width - left - RIGHT),
			height: Math.max(0, size.height - TOP - BOTTOM)
		};
	});
	const xAxis = $derived.by(() => {
		const ticks = xTicks(kind, view.x0, view.x1, Math.max(2, Math.round(area.width / 120)));
		return ticks.values.map((v) => ({ v, text: formatXTick(kind, v, ticks.step) }));
	});

	const toX = (v: number) => ((v - view.x0) / span) * area.width;
	const toY = (v: number) =>
		area.height - ((v - domain[0]) / (domain[1] - domain[0])) * area.height;
	const nameOf = (k: number) => series[k].label ?? series[k].key;
	const valueOf = (v: number, number = formatNumber) =>
		y.format ? y.format(v) : number(v) + (y.unit ? (y.unit === '%' ? '%' : ` ${y.unit}`) : '');

	/** What the cursor reads: the rule snapped to the nearest logged x, and each series there. */
	const cursor = $derived.by(() => {
		if (pointer === null || drag || !area.width) return null;
		const tol = (8 / area.width) * span;
		const x = snapX(series, view.x0 + (pointer / area.width) * span, tol);
		const readings = readAt(series, x, tol).filter((r) => !y.log || r.y > 0);
		const { rows, more } = fitRows(readings.length, Math.floor((area.height - CHROME) / ROW));
		const number = numberFormat(readings.map((r) => r.y));
		return { x, at: toX(x), readings: readings.slice(0, rows), more, number };
	});

	const summary = $derived.by(() => {
		const last = series.map((s) => {
			let i = s.y.length - 1;
			while (i >= 0 && !Number.isFinite(s.y[i])) i--;
			return i < 0 ? null : `${s.label ?? s.key} ${valueOf(s.y[i])}`;
		});
		const latest = last.filter(Boolean).join(', ');
		return (
			`${series.length} series, ${formatX(kind, view.x0)} to ${formatX(kind, view.x1)}.` +
			(latest ? ` Latest: ${latest}.` : '') +
			' Arrow keys pan, plus and minus zoom, 0 shows all.'
		);
	});

	const palette = $derived.by((): Rgba[] => {
		void theme;
		return resolveColors(
			probe,
			series.map((s) => colors.of(s.key))
		);
	});

	/**
	 * What the GPU holds: whose lines, from which x and in which colours, and their copies:
	 * `levels` thinned ones made for `columns` device pixels, then the points. `partial` while
	 * only the coarsest copy is up.
	 */
	let plot: LinePlot | null = null;
	let held: {
		lines: typeof lines;
		origin: number;
		palette: Rgba[];
		columns: number;
		levels: number;
		partial: boolean;
	} | null = null;

	/** Every copy of every line (see `layersOf`), or only the coarsest. */
	const layers = (origin: number, columns: number, levels: number, coarsest = false) =>
		lines.flatMap((l, k) => {
			if (!coarsest) return layersOf(l.x, l.y, k, origin, { ...bounds, columns, levels });
			const t = thin(l.x, l.y, bounds.x0, bounds.x1, columns);
			return stripsOf(t.x, t.y, { series: k, origin });
		});

	/**
	 * Puts the lines on the GPU when they changed. A large series also goes up as thinned
	 * copies for wide views, which light the pixels every point would from four points a pixel
	 * column. A first view of all of it needs only the coarsest copy: the rest follows when the
	 * browser is idle, or at once when the view needs it first.
	 */
	function upload(columns: number, level: () => number) {
		if (!plot) return;
		if (held?.lines !== lines) {
			const levels = levelCount(Math.max(...lines.map((l) => l.y.length)), columns);
			const partial = levels > 0 && range === null;
			plot.setStrips(layers(bounds.x0, columns, levels, partial), palette);
			held = { lines, origin: bounds.x0, palette, columns, levels, partial };
			if (partial) whenIdle(lines);
		}
		if (held.partial && level() > 0) complete();
		if (held.palette !== palette) {
			plot.setColors(palette);
			held = { ...held, palette };
		}
	}

	function complete() {
		if (!plot || !held?.partial) return;
		plot.setStrips(layers(held.origin, held.columns, held.levels), held.palette);
		held = { ...held, partial: false };
	}

	function whenIdle(those: typeof lines) {
		const later = () => {
			if (held?.lines !== those || !held.partial) return;
			complete();
			render();
		};
		if ('requestIdleCallback' in window) requestIdleCallback(later, { timeout: 1000 });
		else setTimeout(later, 100);
	}

	function render() {
		if (!plot || !area.width || !area.height) return;
		const width = Math.round(area.width * size.dpr);
		plot.resize(width, Math.round(area.height * size.dpr));
		const level = () => levelFor(bounds.x1 - bounds.x0, span, width, held!.columns, held!.levels);
		upload(width, level);
		const { origin, partial } = held!;
		const shown = partial ? 0 : level();
		const [x0, x1] = [view.x0 - origin, view.x1 - origin];
		plot.show((s) => s.level === shown && s.x1 >= x0 && s.x0 <= x1);
		plot.draw({
			x0: view.x0,
			x1: view.x1,
			y0: domain[0],
			y1: domain[1],
			origin,
			pen: penOffsets(size.dpr)
		});
	}

	onMount(() => {
		plot = new LinePlot(canvas);
		// Measured now, not on the first resize callback, so the first frame has the lines.
		const measure = () => {
			const next = { width: root.clientWidth, height: root.clientHeight, dpr: devicePixelRatio };
			if (next.width !== size.width || next.height !== size.height || next.dpr !== size.dpr)
				size = next;
		};
		measure();
		// In the next frame: a resize that moves a page scrollbar would otherwise loop.
		const resize = new ResizeObserver(() => requestAnimationFrame(measure));
		resize.observe(root);
		// The theme is the `dark` class on <html>, the accent an inline style there.
		const themes = new MutationObserver(() => theme++);
		themes.observe(document.documentElement, {
			attributes: true,
			attributeFilter: ['class', 'style']
		});
		return () => {
			resize.disconnect();
			themes.disconnect();
			plot?.destroy();
			plot = null;
			held = null;
		};
	});

	$effect(render);

	function show(next: XRange | null) {
		range = next && rangeOf(next, bounds);
	}

	function onwheel(e: WheelEvent) {
		const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? area.height : 1;
		const dx = e.deltaX * unit;
		const dy = e.deltaY * unit;
		const next =
			!e.ctrlKey && Math.abs(dx) > Math.abs(dy)
				? panBy(view, (dx / area.width) * span, bounds)
				: zoomAt(
						view,
						view.x0 + (e.offsetX / area.width) * span,
						// A pinch arrives as a wheel with ctrlKey, in smaller steps.
						Math.exp(dy * (e.ctrlKey ? 0.01 : 0.002)),
						bounds
					);
		// At the ends, the page scrolls on.
		if (next.x0 === view.x0 && next.x1 === view.x1) return;
		e.preventDefault();
		show(next);
	}

	function onpointerdown(e: PointerEvent) {
		if (e.button !== 0) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		drag = { from: e.offsetX, view };
	}

	function onpointermove(e: PointerEvent) {
		pointer = e.offsetX;
		if (!drag) return;
		const moved = ((e.offsetX - drag.from) / area.width) * (drag.view.x1 - drag.view.x0);
		show(panBy(drag.view, -moved, bounds));
	}

	function onkeydown(e: KeyboardEvent) {
		const centre = (view.x0 + view.x1) / 2;
		const keys: Record<string, () => XRange | null> = {
			ArrowLeft: () => panBy(view, -span / 10, bounds),
			ArrowRight: () => panBy(view, span / 10, bounds),
			'+': () => zoomAt(view, centre, 0.8, bounds),
			'=': () => zoomAt(view, centre, 0.8, bounds),
			'-': () => zoomAt(view, centre, 1.25, bounds),
			'0': () => null
		};
		if (!(e.key in keys) || e.metaKey || e.ctrlKey || e.altKey) return;
		e.preventDefault();
		show(keys[e.key]());
	}
</script>

<!--
	@component
	Lines over time, for many points: drawn on the GPU (webgl-plot), with axes, a readout of
	every line at the cursor, and pan (drag, arrow keys) and zoom (wheel, pinch, `+` and `-`).
	Double-click or `0` shows all. Bind `range` to keep or drive the view.

	```svelte
	<TimeChart label="Training loss" x="step" series={runs} {colors} />
	<TimeChart
		label="GPUs allocated"
		series={[{ key: 'h100', x: times, y: allocated }]}
		y={{ min: 0, max: 64, unit: 'GPUs' }}
		bind:range
	/>
	```
-->
<div class={cn('relative h-60 w-full', className)}>
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		bind:this={root}
		class="absolute inset-0 rounded-sm"
		role="img"
		aria-label={label}
		aria-describedby="{id}-summary"
		tabindex="0"
		{onkeydown}
	>
		<span bind:this={probe} class="hidden"></span>
		<svg class="absolute inset-0 size-full" aria-hidden="true">
			<g transform="translate({area.left} {area.top})">
				{#each yAxis as t (t.v)}
					<line x2={area.width} y1={toY(t.v)} y2={toY(t.v)} class="stroke-divider" />
				{/each}
			</g>
		</svg>
		<canvas
			bind:this={canvas}
			class="absolute"
			style:left="{area.left}px"
			style:top="{area.top}px"
			style:width="{area.width}px"
			style:height="{area.height}px"
		></canvas>
		<svg class="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
			<g
				transform="translate({area.left} {area.top})"
				class="fill-muted-foreground text-micro tabular-nums"
			>
				<line x2={area.width} y1={area.height} y2={area.height} class="stroke-border" />
				{#each yAxis as t (t.v)}
					<text x={-8} y={toY(t.v)} dy="0.32em" text-anchor="end">{t.text}</text>
				{/each}
				{#each xAxis as t (t.v)}
					{@const at = toX(t.v)}
					{@const half = (t.text.length * CHAR) / 2}
					{#if at - half >= -area.left && at + half <= area.width + RIGHT}
						<text x={at} y={area.height + 16} text-anchor="middle">{t.text}</text>
					{/if}
				{/each}
				{#if cursor}
					<line x1={cursor.at} x2={cursor.at} y2={area.height} class="stroke-faint" />
					{#each cursor.readings as r (r.series)}
						<circle
							cx={cursor.at}
							cy={toY(y.log ? Math.log10(r.y) : r.y)}
							r="3"
							class="stroke-background"
							stroke-width="1.5"
							style:fill={colors.of(series[r.series].key)}
						/>
					{/each}
				{/if}
			</g>
		</svg>
		<!-- svelte-ignore a11y_no_static_element_interactions -->
		<div
			class="absolute touch-none"
			class:cursor-grabbing={drag}
			style:left="{area.left}px"
			style:top="{area.top}px"
			style:width="{area.width}px"
			style:height="{area.height}px"
			{onpointerdown}
			{onpointermove}
			onpointerup={() => (drag = null)}
			onpointercancel={() => (drag = null)}
			onpointerleave={() => (pointer = null)}
			ondblclick={() => show(null)}
			{@attach (node) => on(node, 'wheel', onwheel, { passive: false })}
		></div>
		{#if cursor?.readings.length}
			{@const side = readoutSide(cursor.at / area.width)}
			<div
				class="pointer-events-none absolute grid min-w-36 gap-0.5 rounded-md border bg-popover px-2 py-1.5 text-small text-popover-foreground shadow-popover"
				style:top="{area.top + 4}px"
				style:left={side === 'right' ? `${area.left + cursor.at + 12}px` : undefined}
				style:right={side === 'left' ? `${size.width - area.left - cursor.at + 12}px` : undefined}
			>
				<div class="text-muted-foreground tabular-nums">{formatX(kind, cursor.x)}</div>
				{#each cursor.readings as r (r.series)}
					<div class="flex items-center gap-2">
						<span
							class="h-0.5 w-3 shrink-0 rounded-full"
							style:background={colors.of(series[r.series].key)}
						></span>
						<span class="min-w-0 flex-1 truncate">{nameOf(r.series)}</span>
						<span class="font-medium tabular-nums">{valueOf(r.y, cursor.number)}</span>
					</div>
				{/each}
				{#if cursor.more}
					<div class="text-muted-foreground">{cursor.more} more</div>
				{/if}
			</div>
		{/if}
	</div>
	<p id="{id}-summary" class="sr-only">{summary}</p>
</div>
