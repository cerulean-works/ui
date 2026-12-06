import { toast } from 'svelte-sonner';
import { render } from 'vitest-browser-svelte';
import { afterEach, describe, expect, it } from 'vitest';
import Toaster from './Toaster.svelte';

const toaster = () => document.querySelector('[data-sonner-toaster]');

describe('Toaster', () => {
	afterEach(() => {
		toast.dismiss();
		document.documentElement.classList.remove('dark');
	});

	it('follows the dark class on the root element, not the OS', async () => {
		render(Toaster);
		toast('Run queued');
		await expect.poll(() => toaster()?.getAttribute('data-sonner-theme')).toBe('light');

		document.documentElement.classList.add('dark');
		await expect.poll(() => toaster()?.getAttribute('data-sonner-theme')).toBe('dark');
	});

	it('keeps a forced theme whatever the root class', async () => {
		render(Toaster, { theme: 'dark' });
		toast('Run queued');
		await expect.poll(() => toaster()?.getAttribute('data-sonner-theme')).toBe('dark');
	});
});
