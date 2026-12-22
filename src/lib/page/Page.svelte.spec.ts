import { page } from 'vitest/browser';
import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import PageFixture from './PageFixture.spec.svelte';
import '../../routes/layout.css';

describe('Page', () => {
	for (const width of ['full', 'wide', 'narrow'] as const) {
		it(`starts the title, the toolbar and the content at one edge (${width})`, async () => {
			render(PageFixture, { width });
			const left = (name: string) => page.getByTestId(name).element().getBoundingClientRect().left;
			const title = page.getByRole('heading', { level: 1 }).element().getBoundingClientRect();
			expect(left('content')).toBe(title.left);
			// A quiet control's text sits 8px inside it, on the title's edge.
			expect(left('tool') + 8).toBe(title.left);
			const action = page.getByTestId('action').element().getBoundingClientRect();
			const content = page.getByTestId('content').element().getBoundingClientRect();
			expect(action.right).toBe(content.right);
		});
	}

	it('keeps the header row at 44px', async () => {
		render(PageFixture, { width: 'wide' });
		const header = page.getByRole('heading', { level: 1 }).element().closest('.h-11')!;
		expect(header.getBoundingClientRect().height).toBe(44);
	});
});
