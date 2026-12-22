import { afterEach, describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import EmptyState from './EmptyState.svelte';
import '../../routes/layout.css';

afterEach(() => (document.body.innerHTML = ''));

describe('EmptyState', () => {
	it('is one 36px line when compact, with no heading', () => {
		render(EmptyState, { title: 'No runs match', compact: true, icon: 'inbox' });
		const block = document.querySelector<HTMLElement>('[data-slot="empty-state"]')!;
		expect(block.getBoundingClientRect().height).toBe(36);
		expect(block.querySelector('h2, svg')).toBeNull();
		expect(block.textContent?.trim()).toBe('No runs match');
	});

	it('announces an error either way', () => {
		render(EmptyState, { title: 'The master is unreachable', compact: true, tone: 'error' });
		expect(document.querySelector('[role="alert"]')).not.toBeNull();
	});
});
