import { beforeEach, describe, expect, it } from 'vitest';
import { PaletteController } from './controller.svelte.js';
import { RECENT_BOOST, RecentVisits, pathOf } from './recent.svelte.js';

const KEY = 'test:recent';
const visit = (href: string, label = href) => ({ href, label });

beforeEach(() => localStorage.clear());

describe('RecentVisits', () => {
	it('puts a visit first, one entry a path however filtered, up to its cap', () => {
		const recent = new RecentVisits({ key: KEY, max: 3 });
		recent.record(visit('/acme/bert?sort=name', 'bert'));
		recent.record(visit('/acme/olive'));
		recent.record(visit('/acme/bert?state=running', 'bert'));
		expect(recent.all.map((v) => v.href)).toEqual(['/acme/bert?state=running', '/acme/olive']);
		recent.record(visit('/a'));
		recent.record(visit('/b'));
		expect(recent.all.map((v) => v.href)).toEqual(['/b', '/a', '/acme/bert?state=running']);
	});

	it('keeps the list in this browser, read back by the next page', () => {
		new RecentVisits({ key: KEY }).record(visit('/acme/bert'));
		expect(new RecentVisits({ key: KEY }).all).toEqual([visit('/acme/bert')]);
	});

	it('reads nothing from a broken store', () => {
		localStorage.setItem(KEY, '{not json');
		expect(new RecentVisits({ key: KEY }).all).toEqual([]);
		localStorage.setItem(KEY, JSON.stringify([{ label: 'no href' }, visit('/ok')]));
		expect(new RecentVisits({ key: KEY }).all).toEqual([visit('/ok')]);
	});

	it('keeps a list per user, a visit made before the user was known joining theirs', () => {
		const recent = new RecentVisits({ key: KEY });
		recent.record(visit('/early'));
		recent.use('ann');
		expect(localStorage.getItem(KEY)).toBeNull();
		recent.record(visit('/ann'));
		expect(recent.all.map((v) => v.href)).toEqual(['/ann', '/early']);
		recent.use('bob');
		expect(recent.all).toEqual([]);
		recent.use('ann');
		expect(recent.all.map((v) => v.href)).toEqual(['/ann', '/early']);
	});

	it('forgets a page that is gone', () => {
		const recent = new RecentVisits({ key: KEY });
		recent.record(visit('/gone?tab=logs'));
		recent.record(visit('/here'));
		recent.forget('/gone');
		expect(recent.all.map((v) => v.href)).toEqual(['/here']);
		expect(new RecentVisits({ key: KEY }).all.map((v) => v.href)).toEqual(['/here']);
	});

	it('lists in the palette first and lifted, without the page itself', () => {
		const recent = new RecentVisits({ key: KEY });
		recent.record(visit('/acme/olive', 'olive'));
		recent.record(visit('/acme/bert', 'bert'));
		const source = recent.source({ current: () => '/acme/bert' });
		expect(source.boost).toBe(RECENT_BOOST);
		const palette = new PaletteController();
		palette.source(source);
		palette.show();
		expect(palette.sections.map((s) => [s.name, s.rows.map((r) => r.item.label)])).toEqual([
			['Recent', ['olive']]
		]);
	});

	it('keeps a hash route as the place, its query dropped', () => {
		expect(pathOf('/acme/bert?sort=name#charts')).toBe('/acme/bert');
		expect(pathOf('/console#/projects/a')).not.toBe(pathOf('/console#/projects/b'));
		expect(pathOf('/console#/projects/a?tab=x')).toBe('/console#/projects/a');
		expect(pathOf('/console?x=1#/projects/a')).toBe('/console#/projects/a');
	});

	it('keeps no visit it could not show: a missing label, stored or recorded', () => {
		localStorage.setItem(KEY, JSON.stringify([{ href: '/acme/x' }]));
		const recent = new RecentVisits({ key: KEY });
		recent.record({ href: '/acme/y', label: undefined as unknown as string });
		expect(recent.all).toEqual([]);
	});
});
