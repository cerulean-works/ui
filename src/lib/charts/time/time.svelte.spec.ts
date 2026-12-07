// The chart lays itself out with the theme's classes; without them it has no size.
import '../../../routes/layout.css';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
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

describe('TimeChart', () => {
	it('is an image named by its label, its lines on a canvas', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Training loss' });
		const chart = page.getByRole('img', { name: 'Training loss' });
		await expect.element(chart).toBeVisible();
		const canvas = container.querySelector('canvas')!;
		expect(canvas.width).toBeGreaterThan(0);
		expect(canvas.getContext('webgl2')).not.toBeNull();
	});

	it('summarises the series, the range and the latest values', async () => {
		render(TimeChart, { series, x: 'step', label: 'Training loss', y: { unit: 'nats' } });
		await expect
			.element(page.getByRole('img'))
			.toHaveAccessibleDescription(
				/^2 series, Step 0 to Step 100\. Latest: mix-w0.8 1 nats, run-b 1.495 nats\./
			);
	});

	it('zooms on the wheel about the pointer, and 0 shows all again', async () => {
		const { container } = render(TimeChart, { series, x: 'step', label: 'Loss' });
		const chart = page.getByRole('img');
		const surface = container.querySelector('.touch-none')!;
		const box = surface.getBoundingClientRect();
		const wheel = new WheelEvent('wheel', {
			deltaY: -300,
			clientX: box.left + box.width / 2,
			clientY: box.top + box.height / 2,
			bubbles: true,
			cancelable: true
		});
		surface.dispatchEvent(wheel);
		expect(wheel.defaultPrevented).toBe(true);
		await expect.element(chart).not.toHaveAccessibleDescription(/Step 0 to Step 100\./);

		await userEvent.click(chart);
		await userEvent.keyboard('0');
		await expect.element(chart).toHaveAccessibleDescription(/Step 0 to Step 100\./);
	});

	it('pans with the arrow keys within the data, and lets the page scroll at full zoom out', async () => {
		const { container } = render(TimeChart, {
			series,
			x: 'step',
			label: 'Loss',
			range: { x0: 20, x1: 40 }
		});
		const chart = page.getByRole('img');
		await expect.element(chart).toHaveAccessibleDescription(/Step 20 to Step 40\./);
		(chart.element() as HTMLElement).focus();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(chart).toHaveAccessibleDescription(/Step 22 to Step 42\./);
		await userEvent.keyboard('{ArrowLeft}'.repeat(20));
		await expect.element(chart).toHaveAccessibleDescription(/Step 0 to Step 20\./);

		await userEvent.keyboard('0');
		const out = new WheelEvent('wheel', { deltaY: 300, bubbles: true, cancelable: true });
		container.querySelector('.touch-none')!.dispatchEvent(out);
		expect(out.defaultPrevented).toBe(false);
	});
});
