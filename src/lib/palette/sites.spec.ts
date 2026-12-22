import { afterEach, describe, expect, it, vi } from 'vitest';
import { CERULEAN_SITES, ceruleanSites } from './sites.js';

afterEach(() => vi.unstubAllGlobals());

describe('ceruleanSites', () => {
	it('lists nothing until something is typed', () => {
		expect(ceruleanSites('flock').items?.('')).toEqual([]);
		expect(ceruleanSites('flock').items?.('  ')).toEqual([]);
	});

	it("leaves out the app's own pages", () => {
		const ids = (app: Parameters<typeof ceruleanSites>[0]) =>
			ceruleanSites(app)
				.items?.('c')
				.map((item) => item.id);
		expect(ids('flock')).toEqual(['canopy', 'slurm', 'burn', 'breadcrumbs', 'nest']);
		expect(ids('canopy')).toEqual(['flock', 'breadcrumbs', 'nest']);
	});

	it('says where a row goes, and goes there in this tab', () => {
		const assign = vi.fn();
		vi.stubGlobal('location', { assign });
		const slurm = ceruleanSites('flock')
			.items?.('slurm')
			.find((item) => item.id === 'slurm');
		expect(slurm?.detail).toBe('canopy.cerulean.works/slurm');
		expect(slurm?.href).toBeUndefined();
		slurm?.run?.();
		expect(assign).toHaveBeenCalledWith('https://canopy.cerulean.works/slurm');
	});

	it('gives every site an https address of its own', () => {
		const hrefs = CERULEAN_SITES.map((site) => site.href);
		expect(new Set(hrefs).size).toBe(hrefs.length);
		expect(hrefs.every((href) => href.startsWith('https://'))).toBe(true);
	});

	it('opens the Nest Console at its own path', () => {
		const nest = CERULEAN_SITES.find((site) => site.id === 'nest');
		expect(nest?.href).toBe('https://nest.cerulean.works/console');
	});
});
