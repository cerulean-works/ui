import { describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { Keymap } from '../keys/keymap.svelte.js';
import KeyboardLayer from '../keys/KeyboardLayer.svelte';
import DataTableKeysFixture from './DataTableKeysFixture.spec.svelte';
import '../../routes/layout.css';

describe('DataTable with listKeys', () => {
	it("opens the cursor row's menu with ⌘ K, its ⋯ shown while in the cursor", async () => {
		const keymap = new Keymap({ navigate: () => {} });
		render(KeyboardLayer, { keymap, onpalette: () => {} });
		render(DataTableKeysFixture, { keymap });
		await userEvent.keyboard('{ArrowDown}{ArrowDown}');
		const row = document.querySelectorAll('[data-keyrow]')[1];
		expect(row.hasAttribute('data-cursor')).toBe(true);
		const trigger = row.querySelector<HTMLElement>('[data-row-menu]')!;
		expect(getComputedStyle(trigger).opacity).toBe('1');
		await userEvent.keyboard('{Meta>}k{/Meta}');
		await expect.element(page.getByRole('menuitem', { name: 'Archive sweep-18' })).toBeVisible();
	});
});
