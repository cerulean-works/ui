import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import Chip from './Chip.svelte';
import '../../routes/layout.css';

describe('Chip', () => {
	it('puts its detail after the label and names the remove button with both', async () => {
		render(Chip, { label: 'ACD115198', detail: 'Foundation models', onremove: () => {} });
		const chip = page.getByText('ACD115198').element().closest('[data-slot="chip"]')!;
		expect(chip.textContent?.replace(/\s+/g, ' ').trim()).toBe('ACD115198 Foundation models');
		await expect
			.element(page.getByRole('button', { name: 'Remove ACD115198 Foundation models' }))
			.toBeInTheDocument();
	});

	it('cuts the detail when short of room and keeps the label whole', async () => {
		render(Chip, {
			label: 'ACD121405',
			detail: 'A project name far too long for the chip it sits in',
			class: 'max-w-40'
		});
		const label = page.getByText('ACD121405').element() as HTMLElement;
		const detail = page.getByText(/far too long/).element() as HTMLElement;
		expect(label.scrollWidth).toBeLessThanOrEqual(label.clientWidth);
		expect(detail.scrollWidth).toBeGreaterThan(detail.clientWidth);
	});

	it('without a detail, is the label alone, cut when long, as before', async () => {
		render(Chip, { label: 'baseline', onremove: () => {} });
		await expect.element(page.getByRole('button', { name: 'Remove baseline' })).toBeInTheDocument();
		const label = page.getByText('baseline').element() as HTMLElement;
		expect(label.classList.contains('truncate')).toBe(true);
	});
});
