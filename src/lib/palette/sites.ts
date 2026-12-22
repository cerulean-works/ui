import type { PaletteSource } from './types.js';

/** Cerulean's sites as people open them. Slurm and Burn are pages of Canopy; the Nest Console
 * lives under `/console`. Granary joins once it has a production address. */
export const CERULEAN_SITES = [
	{ id: 'canopy', app: 'canopy', label: 'Canopy', href: 'https://canopy.cerulean.works' },
	{ id: 'slurm', app: 'canopy', label: 'Slurm', href: 'https://canopy.cerulean.works/slurm' },
	{ id: 'burn', app: 'canopy', label: 'Burn', href: 'https://canopy.cerulean.works/burn' },
	{ id: 'flock', app: 'flock', label: 'Flock', href: 'https://flock.cerulean.works' },
	{
		id: 'breadcrumbs',
		app: 'breadcrumbs',
		label: 'Breadcrumbs',
		href: 'https://breadcrumbs.cerulean.works'
	},
	{ id: 'nest', app: 'nest', label: 'Nest Console', href: 'https://nest.cerulean.works/console' }
] as const;

/** More words a site is found by. */
const KEYWORDS: Record<(typeof CERULEAN_SITES)[number]['id'], string[]> = {
	canopy: ['wall', 'dashboard'],
	slurm: ['cluster', 'jobs', 'queue', 'gpu'],
	burn: ['credits', 'wallet', 'cost'],
	flock: ['runs', 'evals', 'training'],
	breadcrumbs: [],
	nest: ['console', 'controller']
};

/** An app of Cerulean's: the one a palette is drawn in. */
export type CeruleanApp = (typeof CERULEAN_SITES)[number]['app'];

/**
 * A palette source for Cerulean's other sites: found once something is typed, opened in this
 * tab. The pages of `current`, the app it is added to, are left out.
 *
 *   $effect(() => palette.source(ceruleanSites('flock')));
 */
export function ceruleanSites(current: CeruleanApp): PaletteSource {
	return {
		id: 'cerulean',
		order: 1000,
		items: (query) =>
			query.trim()
				? CERULEAN_SITES.filter((site) => site.app !== current).map((site) => ({
						id: site.id,
						label: site.label,
						group: 'Cerulean',
						keywords: ['cerulean', ...KEYWORDS[site.id]],
						detail: site.href.slice('https://'.length),
						icon: 'arrow-up-right' as const,
						run: () => location.assign(site.href)
					}))
				: []
	};
}
