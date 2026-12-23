import type { IconName } from '../icon/icons.js';
import type { CommandItem, PaletteSource } from '../palette/types.js';
import { words } from '../words/index.js';

/** An appearance: `system` follows the operating system. */
export type Theme = 'light' | 'dark' | 'system';

export const THEMES: readonly Theme[] = ['system', 'light', 'dark'];

/** A cookie's or attribute's value as a theme; anything else is `system`. */
export const parseTheme = (value: string | null | undefined): Theme =>
	value === 'light' || value === 'dark' ? value : 'system';

/** The class for `<html>` the server sets from the cookie: only an explicit dark is known. */
export const darkClass = (theme: Theme): string => (theme === 'dark' ? 'dark' : '');

const DARK = '(prefers-color-scheme: dark)';

/**
 * The script for app.html's `<head>`, inline, before the body paints: `system` is resolved
 * there (the server cannot know it) and follows the OS while the page is open. The server sets
 * `data-theme` and the `dark` class from the cookie, so a chosen light or dark never flashes.
 *
 *   <html data-theme="%app.theme%" class="%app.dark%"><head><script>…THEME_SCRIPT…</script>
 */
export const THEME_SCRIPT = `(() => {
	const root = document.documentElement;
	const media = matchMedia('${DARK}');
	const apply = () => {
		if ((root.dataset.theme || 'system') === 'system') root.classList.toggle('dark', media.matches);
	};
	apply();
	media.addEventListener('change', apply);
})();`;

export interface AppearanceOptions {
	/** The cookie that keeps the choice: `flock-theme`. */
	cookie: string;
	/** The cookie's path (default `/`; Nest's `/console`). */
	path?: string;
}

const ICON: Record<Theme, IconName> = { system: 'monitor', light: 'sun', dark: 'moon' };

/**
 * An app's appearance: `set` applies one at once and keeps it for the next page the server
 * renders. `theme` and `dark` mirror `<html>`'s `data-theme` and `dark` class, whoever sets them
 * (the server, `THEME_SCRIPT` when the OS changes, `set`), for what CSS can't reach (a canvas, a
 * chart's colours). On the server `theme` is `system` and `dark` false.
 *
 *   export const appearance = new Appearance({ cookie: 'flock-theme' });
 *   $effect(() => palette.source(appearance.source()));
 */
export class Appearance {
	theme = $state<Theme>('system');
	dark = $state(false);
	readonly #cookie: string;
	readonly #path: string;

	constructor({ cookie, path = '/' }: AppearanceOptions) {
		this.#cookie = cookie;
		this.#path = path;
		if (typeof document === 'undefined') return;
		const root = document.documentElement;
		const read = () => {
			this.dark = root.classList.contains('dark');
			this.theme = parseTheme(root.dataset.theme);
		};
		read();
		new MutationObserver(read).observe(root, {
			attributes: true,
			attributeFilter: ['class', 'data-theme']
		});
	}

	/** Applies an appearance at once and keeps it; `system` keeps nothing and the OS decides. */
	set(theme: Theme) {
		const root = document.documentElement;
		root.dataset.theme = theme;
		root.classList.toggle(
			'dark',
			theme === 'dark' || (theme === 'system' && matchMedia(DARK).matches)
		);
		const keep = theme === 'system' ? '; max-age=0' : `; max-age=${60 * 60 * 24 * 365}`;
		const value = theme === 'system' ? '' : theme;
		document.cookie = `${this.#cookie}=${value}; path=${this.#path}${keep}; samesite=lax`;
	}

	/**
	 * The palette's Appearance: one row at the top level that opens the three choices, the one
	 * in use ticked; typing `dark` finds the choice itself.
	 */
	source(): PaletteSource {
		const choice = (theme: Theme): CommandItem => ({
			id: `theme-${theme}`,
			label: { system: words().useSystem, light: words().useLight, dark: words().useDark }[theme],
			group: words().appearance,
			icon: ICON[theme],
			keywords: ['theme', 'appearance', theme, words().appearance, words()[theme]],
			checked: this.theme === theme,
			run: () => this.set(theme)
		});
		return {
			id: 'appearance',
			order: 90,
			items: (query) =>
				query.trim()
					? THEMES.map(choice)
					: [
							{
								id: 'appearance',
								label: words().appearance,
								group: words().settings,
								icon: this.dark ? 'moon' : 'sun',
								detail: words()[this.theme],
								keywords: ['theme', 'dark', 'light'],
								level: () => ({
									id: 'appearance',
									label: words().appearance,
									items: () => THEMES.map(choice)
								})
							}
						]
		};
	}
}
