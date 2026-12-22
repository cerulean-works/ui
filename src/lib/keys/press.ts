import type { Attachment } from 'svelte/attachments';

/**
 * A nav link that goes on pointerdown, as Linear's does: a click waits for the button's release,
 * about 100ms later. The click that follows is swallowed; Enter, middle and modified clicks (a
 * new tab) keep the link's own behaviour.
 *
 *   <a {href} {@attach goOnPress((href) => keymap.navigate(href))}>Runs</a>
 */
export function goOnPress(navigate: (href: string) => void): Attachment<HTMLAnchorElement> {
	return (node) => {
		let gone = false;
		const down = (e: PointerEvent) => {
			const href = node.getAttribute('href');
			if (!href || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
			gone = true;
			navigate(href);
		};
		const click = (e: MouseEvent) => {
			if (!gone) return;
			gone = false;
			e.preventDefault();
		};
		node.addEventListener('pointerdown', down);
		node.addEventListener('click', click);
		return () => {
			node.removeEventListener('pointerdown', down);
			node.removeEventListener('click', click);
		};
	};
}
