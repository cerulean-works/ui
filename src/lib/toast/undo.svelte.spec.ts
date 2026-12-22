import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { toast } from './index.js';
import Toaster from './Toaster.svelte';

const toasts = () => document.querySelectorAll('[data-sonner-toast]');
const undoButton = () => document.querySelector<HTMLElement>('[data-sonner-toast] [data-button]');

afterEach(async () => {
	toast.dismiss();
	await expect.poll(() => toasts().length).toBe(0);
});

describe('toast.undo', () => {
	it('shows the message with an Undo button that runs once and closes the toast', async () => {
		render(Toaster);
		let undone = 0;
		toast.undo('Archived sweep-17', () => undone++);
		await expect.poll(() => undoButton()?.textContent?.replace(/\s+/g, ' ').trim()).toBe('Undo ⌘Z');
		undoButton()!.click();
		undoButton()?.click();
		expect(undone).toBe(1);
		await expect.poll(() => toasts().length).toBe(0);
	});

	it('binds ⌘ Z while it is up, the newest toast first', async () => {
		render(Toaster);
		const undone: string[] = [];
		toast.undo('Archived a', () => undone.push('a'));
		toast.undo('Archived b', () => undone.push('b'));
		await expect.poll(() => toasts().length).toBe(2);
		await userEvent.keyboard('{Meta>}z{/Meta}');
		expect(undone).toEqual(['b']);
		await userEvent.keyboard('{Meta>}z{/Meta}');
		expect(undone).toEqual(['b', 'a']);
		await userEvent.keyboard('{Meta>}z{/Meta}');
		expect(undone).toEqual(['b', 'a']);
	});

	it('leaves ⌘ Z to a field being typed in', async () => {
		render(Toaster);
		const input = document.createElement('input');
		document.body.append(input);
		input.focus();
		let undone = 0;
		toast.undo('Archived a', () => undone++);
		await userEvent.keyboard('{Meta>}z{/Meta}');
		expect(undone).toBe(0);
		input.remove();
	});

	it('lets go of ⌘ Z once its toast is dismissed', async () => {
		render(Toaster);
		let undone = 0;
		const id = toast.undo('Archived a', () => undone++);
		toast.dismiss(id);
		await expect.poll(() => toasts().length).toBe(0);
		await userEvent.keyboard('{Meta>}z{/Meta}');
		expect(undone).toBe(0);
	});
});
