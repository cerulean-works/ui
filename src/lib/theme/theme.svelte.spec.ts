import { afterEach, describe, expect, it } from 'vitest';
import { PaletteController } from '../palette/controller.svelte.js';
import { Appearance, THEME_SCRIPT, darkClass, parseTheme } from './theme.svelte.js';

const root = document.documentElement;
const cookie = () => document.cookie.split('; ').find((c) => c.startsWith('test-theme='));
const settle = () => new Promise((r) => setTimeout(r));

afterEach(() => {
	root.classList.remove('dark');
	delete root.dataset.theme;
	document.cookie = 'test-theme=; path=/; max-age=0';
});

describe('theme', () => {
	it('reads anything but light or dark as system', () => {
		expect(['light', 'dark', 'system', '', undefined, 'sepia'].map(parseTheme)).toEqual([
			'light',
			'dark',
			'system',
			'system',
			'system',
			'system'
		]);
		expect(darkClass('dark')).toBe('dark');
		expect(darkClass('system')).toBe('');
	});

	it('applies a theme at once, keeps it in the cookie, and mirrors <html>', async () => {
		const appearance = new Appearance({ cookie: 'test-theme' });
		appearance.set('dark');
		expect(root.classList.contains('dark')).toBe(true);
		expect(cookie()).toBe('test-theme=dark');
		await settle();
		expect(appearance.theme).toBe('dark');
		expect(appearance.dark).toBe(true);
		appearance.set('light');
		expect(root.classList.contains('dark')).toBe(false);
		// Set by another hand (the pre-paint script): followed too.
		root.classList.add('dark');
		await settle();
		expect(appearance.dark).toBe(true);
	});

	it('keeps nothing for system: the OS decides', () => {
		const appearance = new Appearance({ cookie: 'test-theme' });
		appearance.set('dark');
		appearance.set('system');
		expect(cookie()).toBeUndefined();
		expect(root.dataset.theme).toBe('system');
		expect(root.classList.contains('dark')).toBe(
			matchMedia('(prefers-color-scheme: dark)').matches
		);
	});

	it('the pre-paint script resolves system, and leaves a chosen theme alone', () => {
		root.dataset.theme = 'system';
		new Function(THEME_SCRIPT)();
		expect(root.classList.contains('dark')).toBe(
			matchMedia('(prefers-color-scheme: dark)').matches
		);
		root.dataset.theme = 'dark';
		root.classList.add('dark');
		new Function(THEME_SCRIPT)();
		expect(root.classList.contains('dark')).toBe(true);
	});

	it('offers Appearance in the palette, and the choices themselves once typed', async () => {
		const appearance = new Appearance({ cookie: 'test-theme' });
		const palette = new PaletteController();
		palette.source(appearance.source());
		palette.show();
		expect(palette.rows.map((r) => r.item.label)).toEqual(['Appearance']);
		palette.query = 'dark';
		const row = palette.rows.find((r) => r.item.label === 'Use the dark theme')!;
		palette.choose(row);
		expect(root.classList.contains('dark')).toBe(true);
		await settle();
		palette.show();
		palette.query = 'theme';
		expect(palette.rows.find((r) => r.item.checked)?.item.label).toBe('Use the dark theme');
	});
});
