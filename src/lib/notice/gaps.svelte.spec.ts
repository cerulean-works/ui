import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import { createRawSnippet } from 'svelte';
import '../../routes/layout.css';
import Notice from './Notice.svelte';
import RadioGroup from '../radio-group/RadioGroup.svelte';
import Swatch from '../swatch/Swatch.svelte';
import Input from '../input/Input.svelte';
import SavedTick from '../saved-tick/SavedTick.svelte';
import { AutoSave } from '../saved-tick/saving.svelte.js';
import Slider from '../slider/Slider.svelte';
import Properties from '../properties/Properties.svelte';

const text = (t: string) => createRawSnippet(() => ({ render: () => `<span>${t}</span>` }));

describe('the smaller parts', () => {
	it('Notice: a broken one is said at once, a note is not', async () => {
		render(Notice, { tone: 'bad', children: text('Quota reached') });
		await expect.element(page.getByRole('alert')).toHaveTextContent('Quota reached');
		render(Notice, { children: text('Nothing yet') });
		expect(page.getByRole('alert').elements()).toHaveLength(1);
	});

	it('RadioGroup: one of a few, by click or the arrows', async () => {
		render(RadioGroup, {
			value: 'private',
			label: 'Visibility',
			options: [
				{ value: 'private', label: 'Private', description: 'Only members see it' },
				{ value: 'org', label: 'Everyone in acme' }
			]
		});
		const group = page.getByRole('radiogroup', { name: 'Visibility' });
		await expect.element(group.getByRole('radio', { name: 'Private' })).toBeChecked();
		await expect
			.element(group.getByRole('radio', { name: 'Private' }))
			.toHaveAccessibleDescription('Only members see it');
		await page.getByText('Everyone in acme').click();
		await expect.element(group.getByRole('radio', { name: 'Everyone in acme' })).toBeChecked();
		await userEvent.keyboard('{ArrowUp}');
		await expect.element(group.getByRole('radio', { name: 'Private' })).toBeChecked();
	});

	it('Swatch: silent unless it means something', async () => {
		render(Swatch, { color: 'var(--series-1)', label: 'Group A' });
		await expect.element(page.getByRole('img', { name: 'Group A' })).toBeVisible();
		const { container } = render(Swatch, { color: '#fff', size: 'sm' });
		const chip = container.querySelector<HTMLElement>('[data-slot="swatch"]')!;
		expect(chip.getAttribute('aria-hidden')).toBe('true');
		expect(chip.getBoundingClientRect().width).toBe(8);
	});

	it('Input: a leading icon, the text clear of it', async () => {
		render(Input, { icon: 'search', placeholder: 'Filter people' });
		const field = page.getByPlaceholder('Filter people').element() as HTMLInputElement;
		expect(getComputedStyle(field).paddingLeft).toBe('32px');
		expect(field.parentElement?.querySelector('svg')).not.toBeNull();
	});

	it('SavedTick: the tick after a save lands, then gone', async () => {
		const saving = new AutoSave();
		render(SavedTick, { saving });
		await expect.element(page.getByRole('status')).toHaveTextContent('');
		saving.saved();
		await expect.element(page.getByRole('status')).toHaveTextContent('Saved');
	});

	it('Slider: stepped by the arrows', async () => {
		render(Slider, {
			type: 'single',
			value: 0.5,
			min: 0,
			max: 1,
			step: 0.1,
			'aria-label': 'Smoothing'
		});
		const thumb = page.getByRole('slider');
		await thumb.click();
		await userEvent.keyboard('{ArrowRight}');
		await expect.element(thumb).toHaveAttribute('aria-valuenow', '0.6');
	});

	it('Properties: a wide label column for long labels', async () => {
		const children = createRawSnippet(() => ({
			render: () => '<div><dt>Allocation expires</dt><dd>in 3 days</dd></div>'
		}));
		await page.viewport(1280, 800);
		const { container } = render(Properties, { labels: 'wide', children });
		expect(container.querySelector('dt')!.getBoundingClientRect().width).toBe(160);
	});

	it('prose-app: markdown at the app scale', async () => {
		const { container } = render(Notice, {
			children: createRawSnippet(() => ({
				render: () => '<div class="prose-app"><h1>About</h1><p>Body</p></div>'
			}))
		});
		const h1 = container.querySelector('h1')!;
		expect(getComputedStyle(h1).fontSize).toBe('15px');
		expect(getComputedStyle(container.querySelector('.prose-app p')!).fontSize).toBe('13px');
	});
});
