// The chart lays itself out with the theme's classes; without them it has no size.
import '../../../routes/layout.css';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { resolveColors, toRgba } from './colors.js';
import TimeChart from './TimeChart.svelte';

describe('toRgba', () => {
	it('reads any colour the browser paints', () => {
		expect(toRgba('#2a78d6')).toEqual([42 / 255, 120 / 255, 214 / 255, 1]);
		expect(toRgba('rgb(42, 120, 214)')).toEqual([42 / 255, 120 / 255, 214 / 255, 1]);
		expect(toRgba('rgba(255, 0, 0, 0.25)')).toEqual([1, 0, 0, 0.25]);
		expect(toRgba('oklch(1 0 0)')).toEqual([1, 1, 1, 1]);
		expect(toRgba('rgb(0 0 0 / 50%)')[3]).toBeCloseTo(0.5, 1);
	});

	it('is transparent for a colour it does not know', () => {
		expect(toRgba('not-a-colour')).toEqual([0, 0, 0, 0]);
	});
});

describe('resolveColors', () => {
	it("resolves variables under the probe's own theme, color-mix included", () => {
		const theme = document.createElement('div');
		theme.style.setProperty('--line', '#ff0000');
		theme.style.setProperty('--mixed', 'color-mix(in srgb, #ff0000 50%, #0000ff)');
		const probe = theme.appendChild(document.createElement('span'));
		document.body.append(theme);
		const [line, mixed] = resolveColors(probe, ['var(--line)', 'var(--mixed)']);
		expect(line).toEqual([1, 0, 0, 1]);
		expect(mixed[0]).toBeCloseTo(0.5, 1);
		expect(mixed[2]).toBeCloseTo(0.5, 1);
		theme.remove();
	});
});

const x = Float64Array.from({ length: 101 }, (_, i) => i);
const series = [
	{ key: 'run-a', label: 'mix-w0.8', x, y: Float64Array.from(x, (i) => 2 - i / 100) },
	{ key: 'run-b', x, y: Float64Array.from(x, (i) => (i === 100 ? NaN : 1 + i / 200)) }
];

/**
 * What the charts' WebGL does, watched from outside: the context each canvas made (asking a
 * canvas for one would make one), how many draw calls each context made, and the colour of
 * the most opaque pixel after its last one, read before the browser clears the buffer.
 */
const contexts = new WeakMap<HTMLCanvasElement, WebGL2RenderingContext>();
const draws = new WeakMap<WebGL2RenderingContext, number>();
const colours = new WeakMap<WebGL2RenderingContext, [number, number, number]>();
const getContext = HTMLCanvasElement.prototype.getContext;
const drawArrays = WebGL2RenderingContext.prototype.drawArrays;
beforeAll(() => {
	HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args) {
		const context = getContext.apply(this, args as never);
		if (args[0] === 'webgl2' && context) contexts.set(this, context as WebGL2RenderingContext);
		return context;
	} as typeof getContext;
	WebGL2RenderingContext.prototype.drawArrays = function (this: WebGL2RenderingContext, ...args) {
		drawArrays.apply(this, args);
		draws.set(this, (draws.get(this) ?? 0) + 1);
		const [w, h] = [this.drawingBufferWidth, this.drawingBufferHeight];
		const px = new Uint8Array(w * h * 4);
		this.readPixels(0, 0, w, h, this.RGBA, this.UNSIGNED_BYTE, px);
		let most = -1;
		for (let i = 0; i < px.length; i += 4) if (px[i + 3] > (px[most + 3] ?? 0)) most = i;
		if (most >= 0) colours.set(this, [px[most], px[most + 1], px[most + 2]]);
	};
});
afterAll(() => {
	HTMLCanvasElement.prototype.getContext = getContext;
	WebGL2RenderingContext.prototype.drawArrays = drawArrays;
});

/** The context the chart made on `canvas`, live; null when it has none or it is lost. */
const live = (canvas: HTMLCanvasElement) => {
	const gl = contexts.get(canvas);
	return gl && !gl.isContextLost() ? gl : null;
};

/** A wheel over the middle of the chart's plot. */
function wheel(container: Element, init: WheelEventInit) {
	const plot = container.querySelector('[data-plot]')!;
	const box = plot.getBoundingClientRect();
	const e = new WheelEvent('wheel', {
		clientX: box.left + box.width / 2,
		clientY: box.top + box.height / 2,
		bubbles: true,
		cancelable: true,
		...init
	});
	plot.dispatchEvent(e);
	return e;
}

describe('TimeChart', () => {
	it('says there is no data in one muted line, with no axes', async () => {
		const empty = [{ key: 'loss', label: 'Loss', x: new Float64Array(), y: new Float32Array() }];
		const { container } = render(TimeChart, { series: empty, x: 'step', label: 'Loss' });
		await expect.element(page.getByText('No data in this range')).toBeVisible();
		expect(container.querySelectorAll('text')).toHaveLength(0);
	});

	it('keeps its axes zoomed between two far points: the line still crosses the view', async () => {
		const sparse = [
			{ key: 'loss', label: 'Loss', x: Float64Array.of(0, 1000), y: Float32Array.of(2, 1) }
		];
		const { container } = render(TimeChart, {
			series: sparse,
			x: 'step',
			label: 'Loss',
			range: { x0: 200, x1: 800 }
		});
		await expect.poll(() => container.querySelectorAll('text').length).toBeGreaterThan(0);
		expect(container.textContent).not.toContain('No data in this range');
	});

	it('is a chart named by its label, its lines on a canvas', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Training loss' });
		const chart = page.getByRole('application', { name: 'Training loss' });
		await expect.element(chart).toBeVisible();
		expect(chart.element().getAttribute('aria-roledescription')).toBe('chart');
		const canvas = container.querySelector('canvas')!;
		expect(canvas.width).toBeGreaterThan(0);
		expect(canvas.getContext('webgl2')).not.toBeNull();
	});

	it('summarises the series, the range and the latest values', async () => {
		render(TimeChart, { series, x: 'step', label: 'Training loss', y: { unit: 'nats' } });
		await expect
			.element(page.getByRole('application'))
			.toHaveAccessibleDescription(
				/^2 series, Step 0 to Step 100\. Latest: mix-w0.8 1 nats, run-b 1.495 nats\./
			);
	});

	it('lets a plain wheel scroll the page, and zooms with Ctrl or Cmd about the pointer', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Loss' });
		const chart = page.getByRole('application');
		expect(wheel(container, { deltaY: -300 }).defaultPrevented).toBe(false);
		await expect.element(chart).toHaveAccessibleDescription(/Step 0 to Step 100\./);

		expect(wheel(container, { deltaY: -300, ctrlKey: true }).defaultPrevented).toBe(true);
		await expect.element(chart).not.toHaveAccessibleDescription(/Step 0 to Step 100\./);
		expect(wheel(container, { deltaY: -300, metaKey: true }).defaultPrevented).toBe(true);

		await userEvent.click(chart);
		await userEvent.keyboard('0');
		await expect.element(chart).toHaveAccessibleDescription(/Step 0 to Step 100\./);
	});

	it('pans on a sideways wheel, and lets the page scroll on at the ends', async () => {
		const { container } = render(TimeChart, {
			series,
			x: 'step',
			label: 'Loss',
			range: { x0: 20, x1: 40 }
		});
		expect(wheel(container, { deltaX: 100 }).defaultPrevented).toBe(true);
		await expect
			.element(page.getByRole('application'))
			.not.toHaveAccessibleDescription(/Step 20 to Step 40\./);
	});

	it('scrolls the page on vertical touch and keeps horizontal drag for panning', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Loss' });
		expect(getComputedStyle(container.querySelector('[data-plot]')!).touchAction).toBe('pan-y');
	});

	it('zooms on a two-finger pinch about the fingers', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Loss' });
		const chart = page.getByRole('application');
		const plot = container.querySelector('[data-plot]') as HTMLElement;
		const box = plot.getBoundingClientRect();
		// Synthetic pointers cannot be captured.
		plot.setPointerCapture = () => {};
		const touch = (type: string, pointerId: number, x: number) =>
			plot.dispatchEvent(
				new PointerEvent(type, {
					pointerId,
					pointerType: 'touch',
					clientX: box.left + x,
					clientY: box.top + box.height / 2,
					bubbles: true
				})
			);
		const mid = box.width / 2;
		touch('pointerdown', 1, mid - 20);
		touch('pointerdown', 2, mid + 20);
		touch('pointermove', 1, mid - 80);
		touch('pointermove', 2, mid + 80);
		// Fingers four times as far apart: a quarter of the steps, about the middle.
		await expect.element(chart).toHaveAccessibleDescription(/Step 3\d(\.\d+)? to Step 6\d/);
		touch('pointerup', 1, mid - 80);
		touch('pointerup', 2, mid + 80);
	});

	it('moves a keyboard cursor point by point and reads it out', async () => {
		const { container } = render(TimeChart, {
			series,
			x: 'step',
			label: 'Loss',
			range: { x0: 20, x1: 40 }
		});
		const chart = page.getByRole('application');
		(chart.element() as HTMLElement).focus();
		const live = container.querySelector<HTMLElement>('[aria-live="polite"]')!;
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(live).toHaveTextContent('Step 30: mix-w0.8 1.7, run-b 1.15');
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(live).toHaveTextContent('Step 31: mix-w0.8 1.69, run-b 1.155');
		await userEvent.keyboard('{ArrowLeft}{ArrowLeft}');
		await expect.element(live).toHaveTextContent(/^Step 29:/);
		// Past the view's edge, the view follows.
		await userEvent.keyboard('{End}');
		await expect.element(live).toHaveTextContent(/^Step 100: mix-w0.8 1$/);
		await expect.element(chart).toHaveAccessibleDescription(/to Step 100\./);
		await userEvent.keyboard('{Escape}');
		await expect.element(live).toHaveTextContent('');
	});

	it('pans with Shift and the arrow keys, within the data', async () => {
		render(TimeChart, { series, x: 'step', label: 'Loss', range: { x0: 20, x1: 40 } });
		const chart = page.getByRole('application');
		await expect.element(chart).toHaveAccessibleDescription(/Step 20 to Step 40\./);
		(chart.element() as HTMLElement).focus();
		await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
		await expect.element(chart).toHaveAccessibleDescription(/Step 22 to Step 42\./);
		await userEvent.keyboard('{Shift>}' + '{ArrowLeft}'.repeat(20) + '{/Shift}');
		await expect.element(chart).toHaveAccessibleDescription(/Step 0 to Step 20\./);
	});

	it('draws again when the browser gives a lost context back', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Loss' });
		const canvas = container.querySelector('canvas')!;
		const gl = live(canvas)!;
		await expect.poll(() => draws.get(gl)).toBeGreaterThan(0);
		const lose = gl.getExtension('WEBGL_lose_context')!;
		const lost = new Promise<Event>((resolve) =>
			canvas.addEventListener('webglcontextlost', resolve)
		);
		lose.loseContext();
		// The chart asked for it back.
		expect((await lost).defaultPrevented).toBe(true);
		const before = draws.get(gl)!;
		const restored = new Promise((resolve) =>
			canvas.addEventListener('webglcontextrestored', resolve)
		);
		// Once the loss's handlers have returned, as the browser requires.
		setTimeout(() => lose.restoreContext());
		await restored;
		expect(gl.isContextLost()).toBe(false);
		await expect.poll(() => draws.get(gl)).toBeGreaterThan(before);
		expect(colours.get(gl)).toBeDefined();
	});

	it('gives its context back off screen and takes it again in view', async () => {
		// More charts than Chrome keeps contexts (16), stacked taller than the screen.
		const count = 24;
		const canvases = Array.from({ length: count }, () =>
			render(TimeChart, {
				series,
				x: 'step',
				label: 'Loss',
				class: 'h-60'
			}).container.querySelector('canvas')!
		);
		for (const i of [0, count - 1, 0]) {
			canvases[i].scrollIntoView();
			await expect.poll(() => live(canvases[i])).not.toBeNull();
			await expect.poll(() => draws.get(live(canvases[i])!) ?? 0).toBeGreaterThan(0);
			await expect.poll(() => canvases.filter(live).length).toBeLessThan(10);
		}
		expect(live(canvases[count - 1])).toBeNull();
		window.scrollTo(0, 0);
	});

	it('keeps its axes and says so when the browser has no WebGL 2', async () => {
		const original = HTMLCanvasElement.prototype.getContext;
		HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, ...args) {
			return args[0] === 'webgl2' ? null : original.apply(this, args as never);
		} as typeof original;
		const error = vi.spyOn(console, 'error').mockImplementation(() => {});
		try {
			render(TimeChart, { series, x: 'step', label: 'Loss' });
			await expect
				.element(page.getByText('The lines could not be drawn: this browser has no WebGL 2.'))
				.toBeVisible();
			await expect.element(page.getByText('100', { exact: true })).toBeInTheDocument();
		} finally {
			HTMLCanvasElement.prototype.getContext = original;
			error.mockRestore();
		}
	});

	it('recolours its lines when a theme scope around it changes', async () => {
		const { container } = render(TimeChart, { series: [series[0]], x: 'step', label: 'Loss' });
		const gl = live(container.querySelector('canvas')!)!;
		const red = () => {
			const [r, , b] = colours.get(gl) ?? [0, 0, 0];
			return r > 200 && b < 80;
		};
		await expect.poll(() => draws.get(gl)).toBeGreaterThan(0);
		expect(red()).toBe(false);
		(container as HTMLElement).style.setProperty('--series-1', '#ff0000');
		await expect.poll(red).toBe(true);
	});

	it('warns in development when x goes back', async () => {
		const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
		const back = [{ key: 'resumed', x: [0, 1, 2, 1, 2], y: [1, 1, 1, 1, 1] }];
		render(TimeChart, { series: back, x: 'step', label: 'Loss' });
		await expect.poll(() => warn.mock.calls.length).toBeGreaterThan(0);
		expect(warn.mock.calls[0][0]).toMatch(/series "resumed" goes back at index 3/);
		warn.mockRestore();
	});
});
