import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { COPIED_MS, copyable } from './copy.svelte.js';
import { tip } from '../hint/hint.svelte.js';

let written: string[];

beforeEach(() => {
	written = [];
	vi.spyOn(navigator.clipboard, 'writeText').mockImplementation(async (text) => {
		written.push(text);
	});
});

afterEach(() => {
	vi.restoreAllMocks();
	document.body.innerHTML = '';
});

function code(text: string) {
	const node = document.createElement('code');
	node.textContent = text;
	document.body.append(node);
	const stop = copyable(text, 'Copy run ID')(node) as () => void;
	return { node, stop };
}

describe('copyable', () => {
	it('makes a plain element a focusable button, named by its hint', () => {
		const { node, stop } = code('run_01HZ');
		expect(node.getAttribute('role')).toBe('button');
		expect(node.getAttribute('tabindex')).toBe('0');
		expect(node.getAttribute('aria-description')).toBe('Copy run ID');
		stop();
		expect(node.hasAttribute('role')).toBe(false);
		expect(node.hasAttribute('tabindex')).toBe(false);
	});

	it('copies on click, says Copied under it and marks it for a moment', async () => {
		const { node } = code('run_01HZ');
		await userEvent.click(node);
		await expect.poll(() => written).toEqual(['run_01HZ']);
		expect(node.hasAttribute('data-copied')).toBe(true);
		expect(tip.owner).toBe(node);
		expect(tip.text).toBe('Copied');
		await expect
			.poll(() => node.hasAttribute('data-copied'), { timeout: COPIED_MS + 500 })
			.toBe(false);
	});

	it('copies from the keyboard with Enter', async () => {
		const { node } = code('abc123');
		node.focus();
		await userEvent.keyboard('{Enter}');
		await expect.poll(() => written).toEqual(['abc123']);
	});
});
