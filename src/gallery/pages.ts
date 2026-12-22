/** One gallery page: a route folder under `src/routes/<group>/<slug>`. */
export interface GalleryPage {
	group: string;
	slug: string;
	title: string;
	href: string;
}

const GROUPS = [
	'primitives',
	'composites',
	'motion',
	'keys',
	'palette',
	'chrome',
	'charts',
	'pages'
];

const title = (slug: string) => slug.replace(/-/g, ' ').replace(/^./, (c) => c.toUpperCase());

/** Every gallery page, found from the route files, grouped in the sidebar's order. */
export function galleryPages(paths: string[]): [string, GalleryPage[]][] {
	const pages = paths
		.map((p) => p.match(/^\.\/([^/]+)\/([^/]+)\/\+page\.svelte$/))
		.filter((m): m is RegExpMatchArray => !!m)
		.map(([, group, slug]) => ({ group, slug, title: title(slug), href: `/${group}/${slug}` }));
	return GROUPS.map((g): [string, GalleryPage[]] => [
		title(g),
		pages.filter((p) => p.group === g).sort((a, b) => a.title.localeCompare(b.title))
	]).filter(([, list]) => list.length);
}
