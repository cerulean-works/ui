import { afterEach, describe, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import HintLayer from './HintLayer.svelte';
import { hint, hintParts, tip } from './hint.svelte.js';

/** A button holding `content`, its hint attached; the attachment's cleanup is returned too. */
function button(content: string, text: string, attrs: Record<string, string> = {}) {
	const node = document.createElement('button');
	node.innerHTML = content;
	for (const [attr, value] of Object.entries(attrs)) node.setAttribute(attr, value);
	document.body.append(node);
	const stop = hint(text)(node) as () => void;
	return { node, stop };
}

afterEach(() => (document.body.innerHTML = ''));

describe('hintParts', () => {
	it('reads short keys after two spaces as keys, the lines under them as more', () => {
		expect(hintParts('Search  ⌘ K')).toEqual({ label: 'Search', keys: '⌘ K', more: '' });
		expect(hintParts('Close  Esc\nDrafts are kept')).toEqual({
			label: 'Close',
			keys: 'Esc',
			more: 'Drafts are kept'
		});
	});

	it('keeps a text without short keys whole', () => {
		const plain = (label: string) => ({ label, keys: '', more: '' });
		expect(hintParts('Copy')).toEqual(plain('Copy'));
		expect(hintParts('Seed  fixed for every run')).toEqual(plain('Seed  fixed for every run'));
	});
});

describe('hint', () => {
	it('names an icon button by its label, describing only its keys', () => {
		const { node, stop } = button('<svg></svg>', 'Close  Esc');
		expect(node.getAttribute('aria-label')).toBe('Close');
		expect(node.getAttribute('aria-description')).toBe('Esc');
		stop();
		expect(node.hasAttribute('aria-label')).toBe(false);
		expect(node.hasAttribute('aria-description')).toBe(false);
	});

	it('says nothing twice for a button already named so', () => {
		expect(button('', 'Copy', { 'aria-label': 'Copy' }).node.hasAttribute('aria-description')).toBe(
			false
		);
		expect(button('Close', 'Close  Esc').node.getAttribute('aria-description')).toBe('Esc');
	});

	it('describes a named button by the whole hint when it says more', () => {
		const { node } = button('Delete', 'Delete the run and its checkpoints');
		expect(node.getAttribute('aria-label')).toBeNull();
		expect(node.getAttribute('aria-description')).toBe('Delete the run and its checkpoints');
	});

	it('hides a hint shown on focus with Escape, focus staying put', async () => {
		render(HintLayer);
		const { node } = button('Copy', 'Copy  ⌘ C');
		await userEvent.keyboard('{Tab}');
		expect(document.activeElement).toBe(node);
		await expect.poll(() => tip.owner).toBe(node);
		await userEvent.keyboard('{Escape}');
		await expect.poll(() => tip.owner).toBeNull();
		expect(document.activeElement).toBe(node);
	});
});
