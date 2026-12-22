<script lang="ts" module>
	import type { SeriesColors } from '../series.js';
	import type { XKind } from './axes.js';
	import type { XRange } from './view.js';

	export interface TimeChartSeries {
		/** Who the line is; its colour follows the key. */
		key: string;
		/** Its name in the readout. Default `key`. */
		label?: string;
		/**
		 * Each point's x, ascending: ms since the epoch, or steps. A resumed run that logs steps
		 * again must drop the repeats (keep the last of each); dev builds warn when x goes back.
		 */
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
		/**
		 * The lines, each with x ascending. Pass typed arrays, or `$state.raw`, for large series;
		 * a new array that reuses a series' `x` and `y` arrays redoes only the series that changed.
		 */
		series: readonly TimeChartSeries[];
		/** What x is: `time` (ms since the epoch, ticks on the clock) or `step`. Default `time`. */
		x?: XKind;
		/** The y axis: log, fixed ends, unit and format. Default linear, fitted to the view. */
		y?: TimeChartY;
		/** The x range in view, `null` for all of it. Pan and zoom write it. */
		range?: TimeChartRange | null;
		/** The chart's colours; share one with its `Legend`. Default one per chart. */
		colors?: SeriesColors;
		/** A wash under each line that fades downward, as under a `Spark`. For a few series. */
		fill?: boolean;
		/** The accessible name: what the chart shows. */
		label: string;
		/** Size it here; default `h-60 w-full`. */
		class?: string;
	}
</script>

<script lang="ts">
	import { DEV } from 'esm-env';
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
		firstDescent,
		layersOf,
		levelCount,
		levelFor,
		lowerBound,
		penOffsets,
		stripsOf,
		thin,
		areaPath,
		type Strip
	} from './lines.js';
	import { keepPlot, type LinePlot } from './plot.js';
	import { fitRows, readAt, readoutSide, snapX, stepX } from './readout.js';
	import { clampRange, extentOf, panBy, rangeOf, yDomain, zoomAt } from './view.js';

	let {
		series,
		x: kind = 'time',
		y = {},
		range = $bindable(null),
		colors = seriesColors(),
		fill = false,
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
	/** The keyboard cursor: an x some series logged, moved with the arrow keys; null when off. */
	let keyed = $state<number | null>(null);
	let drag = $state.raw<{ from: number; view: XRange } | null>(null);
	/** Two fingers on the plot: how far apart they started, and the x and view under them then. */
	let pinch = $state.raw<{ distance: number; centre: number; at: number; view: XRange } | null>(
		null
	);
	/** Bumped when the theme or accent of the page or a scope around the chart changes. */
	let theme = $state(0);
	/** The browser has no WebGL 2: the chart keeps its axes and says it cannot draw lines. */
	let unavailable = $state(false);

	/**
	 * Each series' y as drawn and its extents, kept while its array is the same one at the same
	 * length: a new `series` array with the same arrays in it (a poll where one run moved) redoes
	 * only the runs that changed, and an array appended to in place is read again. On a log axis
	 * y is log10, with gaps where values are not positive.
	 */
	const drawn = new WeakMap<
		object,
		{ log: boolean; length: number; y: ArrayLike<number>; extents: Extents }
	>();
	const lines = $derived(
		series.map((s) => {
			let d = drawn.get(s.y);
			if (d?.log !== !!y.log || d.length !== s.y.length) {
				const ys = y.log ? Float32Array.from(s.y, (v) => (v > 0 ? Math.log10(v) : NaN)) : s.y;
				d = { log: !!y.log, length: s.y.length, y: ys, extents: new Extents(ys) };
				drawn.set(s.y, d);
			}
			return { x: s.x, y: d.y, extents: d.extents };
		})
	);
	const bounds = $derived(extentOf(series) ?? { x0: 0, x1: 1 });
	const view = $derived(range ? clampRange(range, bounds) : bounds);
	/**
	 * No series has a point in view, nor a line across it (points on both sides): the chart says
	 * so in one muted line and draws no axes, so an empty range shows no stray tick or reading.
	 */
	const blank = $derived(
		series.every(({ x }) => {
			// x ascends: find the first point at or after the view's start, then see if it is in view.
			let lo = 0;
			let hi = x.length;
			while (lo < hi) {
				const mid = (lo + hi) >> 1;
				if (x[mid] < view.x0) lo = mid + 1;
				else hi = mid;
			}
			const inView = lo < x.length && x[lo] <= view.x1;
			const across = lo > 0 && lo < x.length;
			return !inView && !across;
		})
	);
	const span = $derived(view.x1 - view.x0);

	if (DEV) {
		$effect(() => {
			for (const s of series) {
				const i = firstDescent(s.x);
				if (i < 0) continue;
				console.warn(
					`TimeChart "${label}": series "${s.key}" goes back at index ${i} ` +
						`(x ${s.x[i - 1]} then ${s.x[i]}). x must ascend: drop repeated steps, ` +
						'keeping the last of each.'
				);
			}
		});
	}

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
	/** Each line's wash, in the plot's pixels, when `fill` is on. */
	const washes = $derived(
		fill
			? lines.map((l) =>
					areaPath(l.x, l.y, { ...view, columns: area.width }, toX, toY, area.height)
				)
			: []
	);
	const nameOf = (k: number) => series[k].label ?? series[k].key;
	const valueOf = (v: number, number = formatNumber) =>
		y.format ? y.format(v) : number(v) + (y.unit ? (y.unit === '%' ? '%' : ` ${y.unit}`) : '');

	/**
	 * What the cursor reads: the rule on the nearest logged x to the pointer, or on the keyboard
	 * cursor's x, and each series there.
	 */
	const cursor = $derived.by(() => {
		if (drag || pinch || !area.width) return null;
		const tol = (8 / area.width) * span;
		const x =
			pointer !== null ? snapX(series, view.x0 + (pointer / area.width) * span, tol) : keyed;
		if (x === null || x < view.x0 || x > view.x1) return null;
		const readings = readAt(series, x, tol).filter((r) => !y.log || r.y > 0);
		const { rows, more } = fitRows(readings.length, Math.floor((area.height - CHROME) / ROW));
		const number = numberFormat(readings.map((r) => r.y));
		return { x, at: toX(x), readings: readings.slice(0, rows), more, number };
	});

	/** What a screen reader hears as the keyboard cursor moves. */
	const announced = $derived.by(() => {
		if (keyed === null || pointer !== null || !cursor) return '';
		const values = cursor.readings.map((r) => `${nameOf(r.series)} ${valueOf(r.y, cursor.number)}`);
		if (cursor.more) values.push(`${cursor.more} more`);
		return `${formatX(kind, cursor.x)}: ${values.join(', ') || 'no values'}`;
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
			' Arrow keys read point by point, Shift and arrows pan, plus and minus zoom, 0 shows all.'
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
	 * What the GPU holds: whose lines in which colours, and their copies: `levels` thinned ones
	 * made for `columns` device pixels, then the points. `partial` while only the coarsest copy
	 * is up.
	 */
	let plot: LinePlot | null = null;
	let held: {
		lines: typeof lines;
		palette: Rgba[];
		columns: number;
		levels: number;
		partial: boolean;
	} | null = null;

	/**
	 * Each line's copies as last made, kept while the line, the range they cover and the copies
	 * asked for are the same, so a new `series` array thins only the runs that changed.
	 */
	const made = new WeakMap<
		ArrayLike<number>,
		{ x: ArrayLike<number>; key: string; strips: Strip[] }
	>();

	/** Every copy of every line (see `layersOf`), or only the coarsest. */
	const layers = (columns: number, levels: number, coarsest = false) =>
		lines.flatMap((l, k) => {
			const key = `${bounds.x0} ${bounds.x1} ${columns} ${coarsest ? 0 : levels}`;
			let m = made.get(l.y);
			if (m?.x !== l.x || m.key !== key) {
				const t = coarsest && thin(l.x, l.y, bounds.x0, bounds.x1, columns);
				const strips = t
					? stripsOf(t.x, t.y, { series: k })
					: layersOf(l.x, l.y, k, { ...bounds, columns, levels });
				m = { x: l.x, key, strips };
				made.set(l.y, m);
			}
			return m.strips[0]?.series === k ? m.strips : m.strips.map((s) => ({ ...s, series: k }));
		});

	/**
	 * Puts the lines on the GPU when they changed. A large series also goes up as thinned
	 * copies for wide views, which light the pixels every point would from four points a pixel
	 * column. A first view of all of it needs only the coarsest copy: the rest follows when the
	 * browser is idle, or at once when the view needs it first.
	 */
	function upload(plot: LinePlot, columns: number, level: () => number) {
		if (held?.lines !== lines) {
			const levels = levelCount(Math.max(...lines.map((l) => l.y.length)), columns);
			const partial = levels > 0 && range === null;
			plot.setStrips(layers(columns, levels, partial), palette);
			held = { lines, palette, columns, levels, partial };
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
		plot.setStrips(layers(held.columns, held.levels), held.palette);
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
		upload(plot, width, level);
		const shown = held!.partial ? 0 : level();
		plot.show((s) => s.level === shown && s.x1 >= view.x0 && s.x0 <= view.x1);
		plot.draw({
			x0: view.x0,
			x1: view.x1,
			y0: domain[0],
			y1: domain[1],
			pen: penOffsets(size.dpr)
		});
	}

	onMount(() => {
		// Measured now, not on the first resize callback, so the first frame has the lines.
		const measure = () => {
			const next = { width: root.clientWidth, height: root.clientHeight, dpr: devicePixelRatio };
			if (next.width !== size.width || next.height !== size.height || next.dpr !== size.dpr)
				size = next;
		};
		measure();
		const stop = keepPlot(canvas, root, (next) => {
			unavailable = next === 'unavailable';
			plot = next === 'unavailable' ? null : next;
			held = null;
			render();
		});
		// In the next frame: a resize that moves a page scrollbar would otherwise loop.
		let pending = 0;
		const resize = new ResizeObserver(() => {
			cancelAnimationFrame(pending);
			pending = requestAnimationFrame(measure);
		});
		resize.observe(root);
		// Moved to a screen of another pixel density, which resizes nothing.
		let density: MediaQueryList;
		const ondensity = () => {
			measure();
			density = matchMedia(`(resolution: ${devicePixelRatio}dppx)`);
			density.addEventListener('change', ondensity, { once: true });
		};
		ondensity();
		// The theme is a `dark` or `light` class and the accent an inline style, on <html> or on
		// any scope around the chart.
		const themes = new MutationObserver(() => theme++);
		for (let el = root.parentElement; el; el = el.parentElement)
			themes.observe(el, { attributes: true, attributeFilter: ['class', 'style'] });
		return () => {
			stop();
			resize.disconnect();
			cancelAnimationFrame(pending);
			density.removeEventListener('change', ondensity);
			themes.disconnect();
			plot = null;
			held = null;
		};
	});

	$effect(render);

	function show(next: XRange | null) {
		range = next && rangeOf(next, bounds);
	}

	/**
	 * A sideways wheel pans; Ctrl or Cmd with the wheel, and a trackpad pinch (which the browser
	 * sends as a wheel with Ctrl), zoom about the pointer. A plain wheel scrolls the page, so a
	 * page of charts scrolls past them.
	 */
	function onwheel(e: WheelEvent) {
		const unit = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? area.height : 1;
		const dx = e.deltaX * unit;
		const dy = e.deltaY * unit;
		const zoom = e.ctrlKey || e.metaKey;
		if (!zoom && Math.abs(dx) <= Math.abs(dy)) return;
		const next = zoom
			? zoomAt(
					view,
					view.x0 + (e.offsetX / area.width) * span,
					// A pinch moves a few pixels an event; a mouse wheel notch is ~100, capped here.
					Math.exp(Math.sign(dy) * Math.min(Math.abs(dy), 25) * 0.01),
					bounds
				)
			: panBy(view, (dx / area.width) * span, bounds);
		// Nothing to move (a sideways wheel at full view): the page or the browser takes it.
		if (next.x0 === view.x0 && next.x1 === view.x1) return;
		e.preventDefault();
		show(next);
	}

	/** Pointers down on the plot, where each is; read only in handlers, so not reactive. */
	// eslint-disable-next-line svelte/prefer-svelte-reactivity
	const touches = new Map<number, { x: number; y: number }>();

	function onpointerdown(e: PointerEvent) {
		if (e.button !== 0) return;
		(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
		touches.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
		keyed = null;
		if (touches.size === 1) drag = { from: e.offsetX, view };
		if (touches.size !== 2) return;
		const [a, b] = touches.values();
		const centre = (a.x + b.x) / 2;
		const at = view.x0 + (centre / area.width) * span;
		pinch = { distance: Math.hypot(a.x - b.x, a.y - b.y), centre, at, view };
		drag = null;
	}

	function onpointermove(e: PointerEvent) {
		pointer = e.offsetX;
		if (touches.has(e.pointerId)) touches.set(e.pointerId, { x: e.offsetX, y: e.offsetY });
		if (pinch && touches.size === 2) {
			const [a, b] = touches.values();
			const distance = Math.hypot(a.x - b.x, a.y - b.y);
			const zoomed = zoomAt(pinch.view, pinch.at, pinch.distance / Math.max(1, distance), bounds);
			// The x that was under the fingers' midpoint stays under it as they move.
			const moved = ((pinch.centre - (a.x + b.x) / 2) / area.width) * (zoomed.x1 - zoomed.x0);
			show(panBy(zoomed, moved, bounds));
			return;
		}
		if (!drag) return;
		const moved = ((e.offsetX - drag.from) / area.width) * (drag.view.x1 - drag.view.x0);
		show(panBy(drag.view, -moved, bounds));
	}

	function onpointerup(e: PointerEvent) {
		touches.delete(e.pointerId);
		pinch = null;
		const [rest] = touches.values();
		drag = rest ? { from: rest.x, view } : null;
	}

	/** The keyboard cursor at `x`, the view moved just enough to keep it in. */
	function moveTo(x: number) {
		keyed = x;
		const edge = span * 0.05;
		if (x < view.x0) show(panBy(view, x - view.x0 - edge, bounds));
		else if (x > view.x1) show(panBy(view, x - view.x1 + edge, bounds));
	}

	function onkeydown(e: KeyboardEvent) {
		if (e.metaKey || e.ctrlKey || e.altKey) return;
		const from = keyed ?? snapX(series, (view.x0 + view.x1) / 2, span);
		const step = (dir: 1 | -1) => () => {
			if (e.shiftKey) return show(panBy(view, (dir * span) / 10, bounds));
			moveTo(keyed === null ? from : (stepX(series, keyed, (dir * span) / 100) ?? keyed));
		};
		const zoom = (factor: number) => () => show(zoomAt(view, keyed ?? from, factor, bounds));
		const keys: Record<string, () => void> = {
			ArrowLeft: step(-1),
			ArrowRight: step(1),
			Home: () => moveTo(snapX(series, bounds.x0, span)),
			End: () => moveTo(snapX(series, bounds.x1, span)),
			'+': zoom(0.8),
			'=': zoom(0.8),
			'-': zoom(1.25),
			'0': () => show(null),
			Escape: () => (keyed = null)
		};
		if (!(e.key in keys) || (e.key === 'Escape' && keyed === null)) return;
		e.preventDefault();
		pointer = null;
		keys[e.key]();
	}
</script>

<!--
	@component
	Lines over time, for many points: drawn on the GPU (webgl-plot), with axes, a readout of
	every line at the cursor, pan (drag, a sideways wheel, Shift and arrow keys) and zoom (Ctrl or
	Cmd and the wheel, a pinch, `+` and `-`). Arrow keys move a cursor point by point and read it
	out. Double-click or `0` shows all. Bind `range` to keep or drive the view.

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
	<!-- An application, so screen readers pass it the arrow keys; Svelte counts it as static. -->
	<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
	<div
		bind:this={root}
		class="absolute inset-0 rounded-sm"
		role="application"
		aria-roledescription="chart"
		aria-label={label}
		aria-describedby="{id}-summary"
		tabindex="0"
		{onkeydown}
		onblur={() => (keyed = null)}
	>
		<span bind:this={probe} class="hidden"></span>
		<svg class="absolute inset-0 size-full" aria-hidden="true">
			<g transform="translate({area.left} {area.top})">
				{#each blank ? [] : yAxis as t (t.v)}
					<line x2={area.width} y1={toY(t.v)} y2={toY(t.v)} class="stroke-divider" />
				{/each}
				{#if washes.length}
					<defs>
						<clipPath id="{id}-plot"><rect width={area.width} height={area.height} /></clipPath>
						{#each series as s, k (s.key)}
							<linearGradient id="{id}-wash-{k}" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0" style:stop-color={colors.of(s.key)} stop-opacity="0.16" />
								<stop offset="1" style:stop-color={colors.of(s.key)} stop-opacity="0" />
							</linearGradient>
						{/each}
					</defs>
					<g clip-path="url(#{id}-plot)">
						{#each washes as d, k (k)}
							<path {d} fill="url(#{id}-wash-{k})" />
						{/each}
					</g>
				{/if}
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
		{#if blank}
			<p
				class="absolute flex items-center text-small text-faint"
				style:left="{area.left}px"
				style:top="{area.top}px"
				style:width="{area.width}px"
				style:height="{area.height}px"
			>
				No data in this range
			</p>
		{:else if unavailable}
			<p
				class="absolute grid place-items-center text-small text-muted-foreground"
				style:left="{area.left}px"
				style:top="{area.top}px"
				style:width="{area.width}px"
				style:height="{area.height}px"
			>
				The lines could not be drawn: this browser has no WebGL 2.
			</p>
		{/if}
		<svg class="pointer-events-none absolute inset-0 size-full overflow-visible" aria-hidden="true">
			<g
				transform="translate({area.left} {area.top})"
				class="fill-muted-foreground text-micro tabular-nums"
			>
				{#if !blank}
					<line x2={area.width} y1={area.height} y2={area.height} class="stroke-border" />
				{/if}
				{#each blank ? [] : yAxis as t (t.v)}
					<text x={-8} y={toY(t.v)} dy="0.32em" text-anchor="end">{t.text}</text>
				{/each}
				{#each blank ? [] : xAxis as t (t.v)}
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
			data-plot
			class="absolute touch-pan-y"
			class:cursor-grabbing={drag}
			style:left="{area.left}px"
			style:top="{area.top}px"
			style:width="{area.width}px"
			style:height="{area.height}px"
			{onpointerdown}
			{onpointermove}
			{onpointerup}
			onpointercancel={onpointerup}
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
				aria-hidden="true"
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
	<p class="sr-only" aria-live="polite">{announced}</p>
</div>
