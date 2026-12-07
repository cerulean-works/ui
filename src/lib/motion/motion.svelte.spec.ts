import '../../routes/layout.css';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { createRawSnippet, flushSync } from 'svelte';
import { describe, expect, it } from 'vitest';
import Spark from '../charts/Spark.svelte';
import HeightBox from './HeightBox.svelte';
import Swap from './Swap.svelte';
import { collapse, drawIn, flipFrom } from './motion.js';

const text = (t: string) => createRawSnippet(() => ({ render: () => `<p>${t}</p>` }));

describe('HeightBox', () => {
	it('takes its content height and eases to a new one', async () => {
		const { container, rerender } = render(HeightBox, {
			children: createRawSnippet(() => ({ render: () => '<div style="height: 40px"></div>' }))
		});
		const box = container.querySelector<HTMLElement>('[data-slot="height-box"]')!;
		await expect.poll(() => box.style.height).toBe('40px');
		expect(getComputedStyle(box).transitionProperty).toBe('height');
		expect(getComputedStyle(box).transitionDuration).toBe('0.16s');
		await rerender({ duration: 400 });
		expect(getComputedStyle(box).transitionDuration).toBe('0.4s');
	});
});

describe('Swap', () => {
	it('shows its first content at once and stacks the new over the old on a new key', async () => {
		const { container, rerender } = render(Swap, { key: 'a', children: text('loss') });
		const cell = container.querySelector('[data-slot="swap"]')!;
		expect(cell.children).toHaveLength(1);
		expect(getComputedStyle(cell.children[0]).opacity).toBe('1');
		await rerender({ key: 'b', out: 300 });
		// For the length of the fade both parts sit in the one cell.
		expect(cell.children).toHaveLength(2);
		await expect.poll(() => cell.children.length, { timeout: 2000 }).toBe(1);
	});
});

describe('collapse', () => {
	it('eases height, padding and opacity from nothing to the element’s own', () => {
		const el = document.createElement('div');
		el.style.cssText = 'height: 30px; padding: 4px 0; opacity: 0.5';
		document.body.append(el);
		const css = collapse(el).css!(0.5, 0.5);
		expect(css).toContain('height: 15px;');
		expect(css).toContain('padding-top: 2px;');
		expect(css).toContain('opacity: 0.25;');
		expect(css).toContain('overflow: hidden;');
		el.remove();
	});
});

describe('flipFrom', () => {
	it('animates from the old box and does nothing when the box is the same', () => {
		const el = document.createElement('div');
		document.body.append(el);
		const to = { x: 0, y: 0, w: 100, h: 50 };
		expect(flipFrom(el, to, to)).toBeNull();
		const a = flipFrom(el, { x: 10, y: 20, w: 50, h: 50 }, to)!;
		const [start] = (a.effect as KeyframeEffect).getKeyframes();
		expect(start.transform).toBe('translate(10px, 20px) scale(0.5, 1)');
		a.cancel();
		el.remove();
	});
});

describe('drawIn', () => {
	it('starts the dash at the share already drawn', () => {
		const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
		const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
		path.setAttribute('d', 'M0,0L100,0');
		svg.append(path);
		document.body.append(svg);
		const a = drawIn(path, { from: 0.25 })!;
		const [start, last] = (a.effect as KeyframeEffect).getKeyframes();
		expect(start.strokeDasharray).toBe('100');
		expect(start.strokeDashoffset).toBe('75');
		expect(last.strokeDashoffset).toBe('0');
		expect(drawIn(path, { from: 1 })).toBeNull();
		a.cancel();
		svg.remove();
	});
});

describe('Spark motion', () => {
	it('draws in once measured, in its own pixels', async () => {
		const { container } = render(Spark, { values: [3, 2, 1], draw: 'in', class: 'h-10 w-40' });
		const svg = container.querySelector('svg')!;
		await expect.poll(() => svg.getAttribute('viewBox')).toBe('0 0 160 40');
		const line = svg.querySelectorAll('path')[1];
		expect(line.getAnimations()).toHaveLength(1);
		expect(line.style.opacity).toBe('');
		expect(container.querySelector('.animate-after-draw')).not.toBeNull();
	});

	it('draws a tail when values are added, and none on first show', async () => {
		const { container, rerender } = render(Spark, {
			values: [3, 2, 1],
			draw: 'new',
			class: 'h-10 w-40'
		});
		const svg = container.querySelector('svg')!;
		await expect.poll(() => svg.getAttribute('viewBox')).toBe('0 0 160 40');
		expect(svg.querySelectorAll('path')).toHaveLength(2);
		await rerender({ values: [3, 2, 1, 0.5] });
		flushSync();
		const paths = svg.querySelectorAll('path');
		expect(paths).toHaveLength(3);
		expect(paths[2].getAnimations()).toHaveLength(1);
	});

	it('puts its end reading by the dot and breathes when live', async () => {
		render(Spark, {
			values: [3, 2, 1],
			live: true,
			class: 'h-20 w-40',
			end: text('1.000')
		});
		await expect.element(page.getByText('1.000')).toBeVisible();
		expect(document.querySelector('.animate-breathe')).not.toBeNull();
	});
});
