import { createRawSnippet } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import Button from './Button.svelte';
import ButtonHintFixture from './ButtonHintFixture.spec.svelte';
import { tip } from '../hint/hint.svelte.js';
import '../../routes/layout.css';

describe('Button', () => {
	it('is disabled and busy while pending', async () => {
		render(Button, { pending: true, icon: 'check', children: textSnippet('Save') });
		const button = page.getByRole('button', { name: 'Save' });
		await expect.element(button).toBeDisabled();
		await expect.element(button).toHaveAttribute('aria-busy', 'true');
		expect(button.element().querySelector('[data-icon="loader-circle"]')).not.toBeNull();
		expect(button.element().querySelector('[data-icon="check"]')).toBeNull();
	});

	it('draws 14px icons in its small sizes, never 12px', async () => {
		for (const size of ['xs', 'icon-xs', 'sm', 'bar', 'icon-bar', 'md'] as const) {
			const { unmount } = render(Button, { size, icon: 'plus', 'aria-label': size });
			const svg = page.getByRole('button', { name: size }).element().querySelector('svg')!;
			expect(svg.getAttribute('width')).toBe('14');
			unmount();
		}
	});

	it('hints an icon-only button by its label, unless the caller hints it', async () => {
		render(ButtonHintFixture);
		const settings = page.getByRole('button', { name: 'Settings' });
		await userEvent.hover(settings);
		await expect.poll(() => tip.text, { timeout: 1500 }).toBe('Settings');
		await userEvent.hover(page.getByRole('button', { name: 'New run' }));
		await expect.poll(() => tip.text, { timeout: 1500 }).toBe('New run  N');
	});

	it('renders a link when given href, unreachable while disabled', async () => {
		render(Button, { href: '/runs', disabled: true, children: textSnippet('Runs') });
		const link = page.getByRole('link', { name: 'Runs' });
		await expect.element(link).toHaveAttribute('aria-disabled', 'true');
		await expect.element(link).not.toHaveAttribute('href');
	});

	it('keeps the primary label colour beside its size', async () => {
		render(Button, { variant: 'primary', children: textSnippet('Go') });
		const cls = page.getByRole('button', { name: 'Go' }).element().className;
		expect(cls).toContain('text-primary-foreground');
		expect(cls).toContain('text-body');
	});

	it('draws the focus ring on keyboard focus', async () => {
		render(Button, { children: textSnippet('Export') });
		const button = page.getByRole('button', { name: 'Export' }).element() as HTMLElement;
		// Focus after a key press counts as keyboard focus.
		await userEvent.keyboard('{Shift}');
		button.focus();
		expect(button.matches(':focus-visible')).toBe(true);
		expect(getComputedStyle(button).outlineStyle).toBe('solid');
	});
});

function textSnippet(text: string) {
	return createRawSnippet(() => ({ render: () => `<span>${text}</span>` }));
}
