import { createRawSnippet } from 'svelte';
import { page, userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it, vi } from 'vitest';
import Fixture from './PickerRemoteFixture.spec.svelte';
import type { PickerItem } from './Picker.svelte';

const box = () => page.getByRole('combobox', { name: 'Owner' });
const rowLabels = () =>
	page
		.getByRole('option')
		.elements()
		.map((el) => el.textContent?.replace(/\s+/g, ' ').trim());

const PEOPLE = ['ann', 'anna', 'annika', 'bob'];

describe('Picker, searched on the server', () => {
	it('asks once enough is typed, aborting the asks it outran, and picks from the answer', async () => {
		const asked: { text: string; signal: AbortSignal }[] = [];
		const search = vi.fn(async (text: string, signal: AbortSignal) => {
			asked.push({ text, signal });
			await new Promise((r) => setTimeout(r, 30));
			return PEOPLE.filter((p) => p.startsWith(text)).map((p): PickerItem => ({
				value: p,
				label: p,
				detail: `${p}@acme.org`
			}));
		});
		render(Fixture, { search });
		await box().click();
		await userEvent.keyboard('a');
		await new Promise((r) => setTimeout(r, 150));
		expect(search).not.toHaveBeenCalled();
		await userEvent.keyboard('nn');
		await expect
			.poll(rowLabels)
			.toEqual(['ann ann@acme.org', 'anna anna@acme.org', 'annika annika@acme.org']);
		await userEvent.keyboard('ik');
		await expect.poll(rowLabels).toEqual(['annika annika@acme.org']);
		// The old answer narrowed at once; the next ask goes out after the rest.
		await expect.poll(() => asked.at(-1)?.text).toBe('annik');
		expect(asked.slice(0, -1).every((a) => a.signal.aborted || a.text === 'ann')).toBe(true);
		await userEvent.keyboard('{Enter}');
		await expect.element(page.getByRole('status')).toHaveTextContent('annika');
	});

	it('says it is searching, in words, until the first answer lands', async () => {
		let land: ((items: PickerItem[]) => void) | undefined;
		const search = () => new Promise<PickerItem[]>((r) => (land = r));
		render(Fixture, { search });
		await box().click();
		await userEvent.keyboard('bo');
		await expect.element(page.getByText('Searching…')).toBeVisible();
		await expect.poll(() => land).toBeTypeOf('function');
		await expect.element(page.getByText('Searching…')).toBeVisible();
		land!([{ value: 'bob', label: 'bob' }]);
		await expect.poll(rowLabels).toEqual(['bob']);
	});

	it('shows a failed search, and stays usable', async () => {
		render(Fixture, {
			search: async () => Promise.reject(new Error("Couldn't reach the directory"))
		});
		await box().click();
		await userEvent.keyboard('bo');
		await expect.element(page.getByRole('alert')).toHaveTextContent("Couldn't reach the directory");
	});
});

describe('Picker, levels', () => {
	it('opens a row with rows inside, and Backspace goes back up', async () => {
		render(Fixture, { levels: true });
		await box().click();
		await userEvent.keyboard('{Enter}');
		await expect.poll(rowLabels).toEqual(['step-100', 'step-200']);
		await expect.element(page.getByText('checkpoints', { exact: true })).toBeVisible();
		await userEvent.keyboard('200');
		await expect.poll(rowLabels).toEqual(['step-200']);
		await userEvent.keyboard('{Backspace}{Backspace}{Backspace}{Backspace}');
		await expect.poll(rowLabels).toEqual(['checkpoints', 'README.md']);
	});

	it('opens on Tab and leaves on Escape, before the list closes', async () => {
		render(Fixture, { levels: true });
		await box().click();
		await userEvent.keyboard('{Tab}');
		await expect.poll(rowLabels).toEqual(['step-100', 'step-200']);
		await expect.element(box()).toHaveFocus();
		await userEvent.keyboard('{Escape}');
		await expect.poll(rowLabels).toEqual(['checkpoints', 'README.md']);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect.element(page.getByRole('status')).toHaveTextContent('readme');
	});

	it('names a value picked inside a level on its trigger', async () => {
		render(Fixture, { levels: true, inline: false });
		await page.getByRole('button', { name: 'Owner' }).click();
		await userEvent.keyboard('{Enter}');
		await expect.poll(rowLabels).toEqual(['step-100', 'step-200']);
		await userEvent.keyboard('{ArrowDown}{Enter}');
		await expect
			.poll(() => document.querySelector('output')?.textContent)
			.toBe('checkpoints/step-100');
		await expect.element(page.getByRole('button', { name: /step-100/ })).toBeVisible();
	});

	it('offers Create only once the server has answered the text', async () => {
		let answer: (items: PickerItem[]) => void = () => {};
		const search = vi.fn(() => new Promise<PickerItem[]>((r) => (answer = r)));
		const oncreate = vi.fn();
		render(Fixture, { search, oncreate });
		await box().click();
		await userEvent.keyboard('gpu');
		await expect.poll(() => search.mock.calls.length).toBe(1);
		await userEvent.keyboard('{Enter}');
		expect(oncreate).not.toHaveBeenCalled();
		answer([{ value: 'gpu', label: 'gpu' }]);
		await expect.poll(rowLabels).toEqual(['gpu']);
		expect(page.getByRole('option', { name: /Create/ }).elements()).toHaveLength(0);
	});

	it('says what to do next when nobody matches, given the text typed', async () => {
		const empty = createRawSnippet((text: () => string) => ({
			render: () => `<p>Invite ${text()}: they appear after their first sign-in</p>`
		}));
		render(Fixture, { search: async () => [], empty });
		await box().click();
		await userEvent.keyboard('zed');
		const next = page.getByText('Invite zed: they appear after their first sign-in');
		await expect.element(next).toBeVisible();
		// Under the list, not an option in it.
		expect(next.element().closest('[role="listbox"]')).toBeNull();
	});
});
