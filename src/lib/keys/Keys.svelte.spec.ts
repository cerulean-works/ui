import { render } from 'vitest-browser-svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Keys from './Keys.svelte';

/** Stands in for the browser's platform on `navigator` itself; deleting it brings back the real one. */
const pretend = (value: string) =>
	Object.defineProperty(navigator, 'platform', { value, configurable: true });

afterEach(() => {
	delete (navigator as { platform?: string }).platform;
});

const caps = (el: Element) => [...el.querySelectorAll('kbd')].map((k) => k.textContent);

describe('Keys', () => {
	it('draws ⌘ and ⌃ as Ctrl off a Mac, where those chords take Ctrl', async () => {
		pretend('Win32');
		const { container } = render(Keys, { keys: '⌘ K' });
		await expect.poll(() => caps(container)).toEqual(['Ctrl', 'K']);
	});

	it('keeps ⌘ on a Mac', async () => {
		pretend('MacIntel');
		const { container } = render(Keys, { keys: '⌘ K' });
		await expect.poll(() => caps(container)).toEqual(['⌘', 'K']);
	});

	it('reads two bare letters as a sequence', async () => {
		const { container } = render(Keys, { keys: 'G R' });
		expect(container.textContent).toMatch(/G\s*then\s*R/);
	});
});
