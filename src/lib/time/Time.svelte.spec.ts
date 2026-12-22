import { describe, expect, it } from 'vitest';
import { render } from 'vitest-browser-svelte';
import { clock, tickFor, watch } from './ticker.svelte.js';
import Time from './Time.svelte';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

describe('tickFor', () => {
	it('ticks less often as a time ages, either side of now', () => {
		expect(tickFor(5_000)).toBe(5000);
		expect(tickFor(-5_000)).toBe(5000);
		expect(tickFor(10 * 60_000)).toBe(15_000);
		expect(tickFor(5 * 3_600_000)).toBe(60_000);
		expect(tickFor(3 * 86_400_000)).toBe(3_600_000);
	});
});

describe('the clock', () => {
	it('ticks every 5 seconds while a young time is watched, and stops once none is', async () => {
		const stop = watch(Date.now() - 5000);
		const from = clock.now;
		await expect.poll(() => clock.now, { timeout: 6000 }).toBeGreaterThan(from);
		stop();
		const stopped = clock.now;
		await sleep(5500);
		expect(clock.now).toBe(stopped);
	});
});

describe('Time', () => {
	it('says how long ago, with its exact time machine-readable and on hover', async () => {
		const at = Date.now() - 3 * 3_600_000;
		render(Time, { value: at });
		const time = document.querySelector('time')!;
		expect(time.textContent?.trim()).toBe('3h ago');
		expect(time.getAttribute('datetime')).toBe(new Date(at).toISOString());
		expect(time.getAttribute('aria-description')).toMatch(/UTC$/);
		// A time today says so, with its offset rather than a zone id.
		const said = time.getAttribute('aria-description') ?? '';
		if (new Date(at).toDateString() === new Date().toDateString()) expect(said).toMatch(/^Today, /);
		expect(said).toMatch(/ (GMT|UTC)([+-]\d+(:\d\d)?)?\n/);
	});

	it('counts up as the clock ticks', async () => {
		render(Time, { value: Date.now() - 57_000 });
		const time = document.querySelector('time')!;
		expect(time.textContent?.trim()).toBe('just now');
		await expect.poll(() => time.textContent?.trim(), { timeout: 7000 }).toBe('1m ago');
	});

	it('shows a dash for a time it cannot read', () => {
		render(Time, { value: 'never' });
		expect(document.querySelector('time')).toBeNull();
		expect(document.body.textContent).toContain('–');
	});
});
