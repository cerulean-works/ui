import type { Attachment } from 'svelte/attachments';

/**
 * Marks a sideways scroller with `data-more` while content runs on past its right edge, so its
 * class can fade that edge (`data-more:mask-*`): more columns that way.
 */
export const scrollFade: Attachment<HTMLElement> = (el) => {
	const update = () => {
		const more = el.scrollLeft + el.clientWidth < el.scrollWidth - 1;
		el.toggleAttribute('data-more', more);
	};
	update();
	el.addEventListener('scroll', update, { passive: true });
	const resized = new ResizeObserver(update);
	resized.observe(el);
	if (el.firstElementChild) resized.observe(el.firstElementChild);
	return () => {
		el.removeEventListener('scroll', update);
		resized.disconnect();
	};
};
