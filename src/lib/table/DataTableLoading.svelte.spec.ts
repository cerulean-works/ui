import { render } from 'vitest-browser-svelte';
import { describe, expect, it } from 'vitest';
import DataTable from './DataTable.svelte';
import '../../routes/layout.css';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const bodyRows = () => document.querySelectorAll('[role="rowgroup"] [role="row"]');

const props = {
	rows: [] as { id: string }[],
	key: (r: { id: string }) => r.id,
	columns: [
		{ id: 'name', label: 'Name', value: (r: { id: string }) => r.id },
		{ id: 'gpus', label: 'GPUs', value: () => 1, align: 'end' as const }
	],
	label: 'Runs',
	loading: 3
};

describe('DataTable loading', () => {
	it('shows nothing for the first 400 ms, then placeholder rows in the real columns', async () => {
		render(DataTable<{ id: string }>, props);
		expect(document.querySelector('[role="table"]')?.getAttribute('aria-busy')).toBe('true');
		await sleep(300);
		expect(bodyRows()).toHaveLength(0);
		await expect.poll(() => bodyRows().length, { timeout: 400 }).toBe(3);
		expect(bodyRows()[0].querySelectorAll('[role="cell"]').length).toBeGreaterThanOrEqual(2);
	});

	it('draws the rows once they have come', async () => {
		const { rerender } = render(DataTable<{ id: string }>, props);
		await expect.poll(() => bodyRows().length, { timeout: 800 }).toBe(3);
		await rerender({ ...props, rows: [{ id: 'sweep-17' }], loading: undefined });
		await expect.poll(() => bodyRows().length).toBe(1);
		expect(bodyRows()[0].textContent).toContain('sweep-17');
	});

	it('keeps the rows there through a quick reload, and the header with an empty state', async () => {
		const rows = [{ id: 'sweep-17' }, { id: 'sweep-18' }];
		const { rerender } = render(DataTable<{ id: string }>, {
			...props,
			rows,
			loading: undefined,
			empty: undefined
		});
		await rerender({ ...props, rows, loading: 2 });
		await sleep(200);
		expect(bodyRows()).toHaveLength(2);
		expect(bodyRows()[0].textContent).toContain('sweep-17');
		await rerender({ ...props, rows: [], loading: 2 });
		const header = document.querySelector<HTMLElement>('[role="table"] > [role="rowgroup"]');
		expect(header?.hidden).toBe(false);
	});
});
