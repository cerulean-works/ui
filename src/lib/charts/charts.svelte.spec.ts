import { page } from 'vitest/browser';
import Breakdown from './Breakdown.svelte';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import Bar from './Bar.svelte';
import Legend from './Legend.svelte';
import Meter from './Meter.svelte';
import Spark from './Spark.svelte';
import { seriesColors } from './series.js';

describe('Spark', () => {
	it('says there is no data in one muted line, with no dot or reading', async () => {
		const { container } = render(Spark, { values: [null, null] });
		await expect.element(page.getByText('No data in this range')).toBeVisible();
		expect(container.querySelector('svg')).toBeNull();
	});

	it('is an image named by its label', async () => {
		render(Spark, { values: [3, 2, 1], label: 'Loss, last hour' });
		await expect.element(page.getByRole('img', { name: 'Loss, last hour' })).toBeVisible();
	});

	it('is hidden from assistive tech without a label', async () => {
		const { container } = render(Spark, { values: [3, 2, 1] });
		expect(container.firstElementChild?.getAttribute('aria-hidden')).toBe('true');
		expect(page.getByRole('img').elements()).toHaveLength(0);
	});
});

describe('Bar', () => {
	it('is a meter with its value, whole and share', async () => {
		render(Bar, { value: 213, max: 256, label: 'GPUs in use' });
		const bar = page.getByRole('meter', { name: 'GPUs in use' });
		await expect.element(bar).toHaveAttribute('aria-valuenow', '213');
		await expect.element(bar).toHaveAttribute('aria-valuemax', '256');
		await expect.element(bar).toHaveAttribute('aria-valuetext', '83%');
	});
});

describe('Meter', () => {
	it('reads as a meter with the share and what it is out of', async () => {
		render(Meter, { label: 'Memory', value: 88.2, max: 126, unit: 'GB' });
		const meter = page.getByRole('meter', { name: 'Memory' });
		await expect.element(meter).toHaveAttribute('aria-valuetext', '70%, 88.2 of 126 GB');
		await expect.element(meter).toHaveTextContent('70%');
		expect(page.getByRole('meter').elements()).toHaveLength(1);
	});

	it('is a plain group without a whole', async () => {
		render(Meter, { label: 'Queued', value: 42, unit: 'jobs' });
		const group = page.getByRole('group', { name: 'Queued' });
		await expect.element(group).toHaveTextContent('42');
		await expect.element(group).not.toHaveAttribute('aria-valuenow');
	});
});

describe('Legend', () => {
	it('lists each key in the colour the chart gave it', async () => {
		const colors = seriesColors();
		colors.of('eval');
		render(Legend, { keys: ['train', 'eval'], colors });
		const items = page.getByRole('listitem').elements() as HTMLElement[];
		expect(items.map((li) => li.textContent?.trim())).toEqual(['train', 'eval']);
		const swatch = (li: HTMLElement) => (li.firstElementChild as HTMLElement).style.background;
		expect(swatch(items[0])).toBe('var(--series-2)');
		expect(swatch(items[1])).toBe('var(--series-1)');
	});
});

describe('Breakdown', () => {
	it('puts the total under the amounts and its unit, apart, under the shares', () => {
		render(Breakdown, {
			title: 'GPUs',
			parts: [
				{ label: 'Training', value: 300 },
				{ label: 'Eval', value: 115 }
			],
			unit: 'GPUs'
		});
		const rows = [...document.querySelectorAll('tr')];
		const total = rows.at(-1)!.querySelectorAll('td');
		const amount = rows[0].querySelectorAll('td');
		expect([...total].map((td) => td.textContent?.trim())).toEqual(['', 'Total', '415', 'GPUs']);
		expect(total[2].getBoundingClientRect().right).toBe(amount[2].getBoundingClientRect().right);
	});
});

describe('Breakdown of a quota', () => {
	it('holds what the parts leave in its rest row, so the rows add up to the total', () => {
		render(Breakdown, {
			title: 'Storage',
			parts: [
				{ label: 'Checkpoints', value: 5 },
				{ label: 'Other', value: 1 }
			],
			total: 8,
			rest: 'Free'
		});
		const texts = [...document.querySelectorAll('tr')].map((tr) =>
			[...tr.querySelectorAll('td')].map((td) => td.textContent?.trim()).join('|')
		);
		expect(texts).toContain('|Free|2|25%');
		expect(texts.at(-1)).toBe('|Total|8|');
	});
});
