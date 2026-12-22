import type { Attachment } from 'svelte/attachments';

/**
 * A nav link that goes on pointerdown, as Linear's does: a click waits for the button's release,
 * about 100ms later. The click that follows is swallowed; Enter, middle and modified clicks (a
 * new tab) keep the link's own behaviour. Only a mouse goes on press: a finger or a pen may be
 * starting a scroll, so it goes on its click.
 *
 *   <a {href} {@attach goOnPress((href) => keymap.navigate(href))}>Runs</a>
 */
export function goOnPress(navigate: (href: string) => void): Attachment<HTMLAnchorElement> {
	return (node) => {
		let gone = false;
		const down = (e: PointerEvent) => {
			gone = false;
			const href = node.getAttribute('href');
			if (e.pointerType !== 'mouse' || !href || e.button !== 0) return;
			if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			gone = true;
			navigate(href);
		};
		const click = (e: MouseEvent) => {
			// A keyboard click (detail 0) is always the link's own, even after a press released
			// off the link, which left no click to swallow.
			const swallow = gone && e.detail !== 0;
			gone = false;
			if (swallow) e.preventDefault();
		};
		node.addEventListener('pointerdown', down);
		node.addEventListener('click', click);
		return () => {
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('click', click);
		};
	};
}
