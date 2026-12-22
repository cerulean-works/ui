import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { render } from 'vitest-browser-svelte';
import NavigationProgress, { PROGRESS_DELAY } from './NavigationProgress.svelte';

const bar = () => document.querySelector('[role="progressbar"]');

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
	vi.useRealTimers();
	document.body.innerHTML = '';
});

describe('NavigationProgress', () => {
	it('shows nothing for a quick load', async () => {
		const { rerender } = render(NavigationProgress, { loading: true });
		await vi.advanceTimersByTimeAsync(PROGRESS_DELAY - 50);
		await rerender({ loading: false });
		await vi.advanceTimersByTimeAsync(500);
		expect(bar()).toBeNull();
	});

	it('shows a progress bar once a load runs past the delay, then goes', async () => {
		const { rerender } = render(NavigationProgress, { loading: true });
		await vi.advanceTimersByTimeAsync(PROGRESS_DELAY + 10);
		expect(bar()?.getAttribute('aria-label')).toBe('Loading the page');
		await rerender({ loading: false });
		await vi.advanceTimersByTimeAsync(500);
		expect(bar()).toBeNull();
	});
});
