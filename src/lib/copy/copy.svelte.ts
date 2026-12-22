import type { Attachment } from 'svelte/attachments';
import { hint, tip } from '../hint/hint.svelte.js';
import { toast } from '../toast/index.js';

/** How long the check (or `Copied`) stays before the element is itself again. */
export const COPIED_MS = 1500;

/**
 * Puts a text on the clipboard; true once it is there. Without a clipboard (plain http away from
 * localhost, or permission refused) an error toast shows the text to select by hand.
 */
export async function copyText(text: string): Promise<boolean> {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		toast.error(`Couldn't copy. Select it by hand: ${text}`);
		return false;
	}
}

const CONTROL = 'a[href], button, input, select, textarea, [role="button"]';

/**
 * Copies `text` when the element is clicked (or, focused, Enter or Space is pressed): an id, a
 * hash, a chip. The hint says `label` (default `Copy`); once copied it says `Copied` under the
 * element for a moment and the element carries `data-copied`, for its tick
 * (`data-copied:text-state-finished`). A plain element becomes a focusable button.
 *
 *   <code {@attach copyable(run.id, 'Copy run ID')}>{run.id}</code>
 */
export function copyable(text: string, label = 'Copy'): Attachment<HTMLElement> {
	return (node) => {
		const plain = !node.matches(CONTROL);
		const added: string[] = [];
		const set = (attr: string, value: string) => {
			if (node.hasAttribute(attr)) return;
			node.setAttribute(attr, value);
			added.push(attr);
		};
		if (plain) {
			set('role', 'button');
			set('tabindex', '0');
		}
		const unhint = hint(label)(node);
		let timer: ReturnType<typeof setTimeout> | undefined;
		const copy = async () => {
			if (!(await copyText(text))) return;
			node.setAttribute('data-copied', '');
			const box = node.getBoundingClientRect();
			Object.assign(tip, { text: 'Copied', x: box.left, y: box.bottom + 6, below: true });
			tip.owner = node;
			clearTimeout(timer);
			timer = setTimeout(() => {
				node.removeAttribute('data-copied');
				if (tip.owner === node) tip.owner = null;
			}, COPIED_MS);
		};
		const key = (e: KeyboardEvent) => {
			if (!plain || (e.key !== 'Enter' && e.key !== ' ')) return;
			e.preventDefault();
			copy();
		};
		node.addEventListener('click', copy);
		node.addEventListener('keydown', key);
		return () => {
			clearTimeout(timer);
			node.removeEventListener('click', copy);
			node.removeEventListener('keydown', key);
			node.removeAttribute('data-copied');
			for (const attr of added) node.removeAttribute(attr);
			if (typeof unhint === 'function') unhint();
		};
	};
}
