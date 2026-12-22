import { describe, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import Slider from './Slider.svelte';

describe('Slider', () => {
	it('names the thumb a screen reader lands on', async () => {
		render(Slider, { type: 'single', value: 0.5, max: 1, step: 0.1, 'aria-label': 'Smoothing' });
		await expect.element(page.getByRole('slider', { name: 'Smoothing' })).toBeInTheDocument();
	});

	it('names each thumb of a range by its end', async () => {
		render(Slider, { type: 'multiple', value: [2, 8], max: 10, 'aria-label': 'Steps' });
		await expect.element(page.getByRole('slider', { name: 'Steps, start' })).toBeInTheDocument();
		await expect.element(page.getByRole('slider', { name: 'Steps, end' })).toBeInTheDocument();
	});
});
