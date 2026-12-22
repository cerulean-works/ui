import { describe, expect, it } from 'vitest';
import {
	checkCramming,
	checkCuts,
	checkDeadSpace,
	checkEdges,
	checkLists,
	checkSiblings,
	checkWidths,
	clusterValues,
	mode
} from './checks.ts';
import { TOLERANCES as T } from './config.ts';
import type { Box, Edge, PageMeasure } from './measure.ts';

const box = (x: number, y: number, w: number, h: number): Box => ({ x, y, w, h });
const el = (selector: string, b: Box) => ({ selector, box: b });

function page(parts: Partial<PageMeasure> = {}): PageMeasure {
	return {
		url: 'http://x/',
		viewport: { width: 1280, height: 800 },
		scope: el('main', box(0, 0, 1280, 800)),
		content: el('main', box(24, 0, 960, 800)),
		header: el('header', box(0, 0, 1280, 44)),
		edges: [],
		rows: [],
		lists: [],
		cuts: [],
		cards: [],
		firstScreen: { texts: 10, colors: ['rgb(0, 96, 176)'], coloured: 4 },
		...parts
	};
}

const edge = (offset: number, frame: Edge['frame'] = 'card', side: Edge['side'] = 'left') => ({
	selector: `p.at-${offset}`,
	box: box(offset, 0, 10, 10),
	kind: 'content' as const,
	side,
	frame,
	offset
});

describe('clusterValues', () => {
	it('is empty for no values', () => {
		expect(clusterValues([], 1)).toEqual([]);
	});

	it('groups within the tolerance of a cluster first value, not by chaining', () => {
		const c = clusterValues([10, 10.5, 11, 11.8, 12.6], 1);
		expect(c.map((x) => x.members.length)).toEqual([3, 2]);
		expect(c[0]).toMatchObject({ min: 10, max: 11, at: 10.5 });
	});

	it('keeps members as indices of the input order', () => {
		expect(clusterValues([30, 10, 30], 1).map((c) => c.members)).toEqual([[1], [0, 2]]);
	});
});

describe('mode', () => {
	it('rounds to half pixels and breaks ties by first seen', () => {
		expect(mode([37.2, 36, 37.1, 36])).toBe(37);
		expect(mode([36, 37])).toBe(36);
		expect(mode([])).toBe(0);
	});
});

describe('checkEdges', () => {
	it('fails the near miss against the busier cluster', () => {
		const f = checkEdges(page({ edges: [edge(16), edge(16), edge(19)] }), T, 4);
		expect(f).toHaveLength(1);
		expect(f[0]).toMatchObject({ selector: 'p.at-19', numbers: { offset: 19, cluster: 16 } });
	});

	it('flags the larger offset on a tie, and nothing past the near-miss reach', () => {
		expect(checkEdges(page({ edges: [edge(16), edge(19)] }), T, 4)[0].selector).toBe('p.at-19');
		expect(checkEdges(page({ edges: [edge(16), edge(16 + T.nearMiss + 1)] }), T, 4)).toEqual([]);
	});

	it('compares page and card frames apart', () => {
		expect(checkEdges(page({ edges: [edge(16, 'card'), edge(18, 'page')] }), T, 4)).toEqual([]);
	});

	it('compares a surface inside a card with its own kind, and counts it with the cards', () => {
		const inset = [edge(16), edge(16), edge(12, 'inset')];
		expect(checkEdges(page({ edges: inset }), T, 4)).toEqual([]);
		const lefts = [edge(0, 'page'), edge(16), edge(40), edge(12, 'inset'), edge(40, 'inset')];
		const f = checkEdges(page({ edges: lefts }), T, 3);
		expect(f.map((x) => x.numbers)).toEqual([{ leftEdges: 4, declared: 3 }]);
	});

	it('fails more left-edge clusters than declared, counting right edges never', () => {
		const lefts = [0, 16, 40, 80].map((o) => edge(o));
		expect(checkEdges(page({ edges: lefts }), T, 4)).toEqual([]);
		const five = checkEdges(page({ edges: [...lefts, edge(120)] }), T, 4);
		expect(five.map((f) => f.numbers)).toEqual([{ leftEdges: 5, declared: 4 }]);
		const right = [...lefts, edge(120, 'card', 'right')];
		expect(checkEdges(page({ edges: right }), T, 4)).toEqual([]);
	});
});

describe('checkSiblings', () => {
	const row = (cards: { b: Box; spans?: boolean }[]) =>
		page({
			rows: [
				{
					parent: el('div.row', box(0, 0, 900, 400)),
					cards: cards.map((c, i) => ({ ...el(`div.c${i}`, c.b), spans: c.spans ?? false }))
				}
			]
		});

	it('passes equal cards and fails a taller one with each spread', () => {
		expect(
			checkSiblings(row([{ b: box(0, 0, 400, 200) }, { b: box(410, 0, 400, 200) }]), T)
		).toEqual([]);
		const [f] = checkSiblings(row([{ b: box(0, 0, 400, 200) }, { b: box(410, 0, 400, 260) }]), T);
		expect(f.numbers).toMatchObject({ topSpread: 0, bottomSpread: 60, heightSpread: 60 });
	});

	it('checks only the top of a card spanning rows', () => {
		const spans = row([{ b: box(0, 0, 400, 200) }, { b: box(410, 0, 400, 410), spans: true }]);
		expect(checkSiblings(spans, T)).toEqual([]);
		const low = row([{ b: box(0, 0, 400, 200) }, { b: box(410, 4, 400, 410), spans: true }]);
		expect(checkSiblings(low, T)[0].numbers.topSpread).toBe(4);
	});

	it('allows sub-pixel differences up to the tolerance', () => {
		const r = row([{ b: box(0, 0, 400, 200) }, { b: box(410, 0.4, 400, 199.6) }]);
		expect(checkSiblings(r, T)).toEqual([]);
	});
});

describe('checkLists', () => {
	it('fails rows off the usual height, past the tolerance only', () => {
		const rows = [37, 37, 37, 36, 76].map((h, i) => el(`li.r${i}`, box(0, i * 40, 300, h)));
		const [f] = checkLists(page({ lists: [{ parent: el('ul', box(0, 0, 300, 300)), rows }] }), T);
		expect(f.numbers).toEqual({ rows: 5, odd: 1, usual: 37 });
		expect(f.boxes).toEqual([rows[4].box]);
	});
});

describe('checkCuts and checkDeadSpace', () => {
	it('fails a cut past its tolerance only', () => {
		const cut = (by: number) => ({
			item: el('li', box(0, 0, 100, 28)),
			clipper: el('ul', box(0, 0, 100, 100)),
			by
		});
		expect(checkCuts(page({ cuts: [cut(1), cut(24)] }), T).map((f) => f.numbers.by)).toEqual([24]);
	});

	it('fails a card over the empty limit', () => {
		const card = (empty: number) => ({ item: el('div', box(0, 0, 300, 300)), empty, content: [] });
		const f = checkDeadSpace(page({ cards: [card(T.maxEmpty), card(0.6)] }), T);
		expect(f.map((x) => x.numbers.empty)).toEqual([60]);
	});
});

describe('checkWidths', () => {
	const at = (name: string, content: Box | null, fullBleed = false) => ({
		name,
		fullBleed,
		measure: page({ content: content && el('div.col', content) })
	});

	it('fails the page off the usual column, not the full-bleed one', () => {
		const out = checkWidths(
			[
				at('a', box(270, 0, 984, 800)),
				at('b', box(270, 0, 984, 800)),
				at('c', box(430, 0, 664, 800)),
				at('wall', box(0, 0, 1280, 800), true)
			],
			T
		);
		expect(out.get('a')).toEqual([]);
		expect(out.get('wall')).toEqual([]);
		expect(out.get('c')?.[0].numbers).toMatchObject({ left: 430, width: 664, usualWidth: 984 });
	});

	it('skips a page with no content box', () => {
		const out = checkWidths([at('a', box(270, 0, 984, 800)), at('empty', null)], T);
		expect([...out.values()].flat()).toEqual([]);
	});
});

describe('checkCramming', () => {
	it('passes equal counts and fails each higher count', () => {
		const before = page();
		expect(checkCramming(page(), before)).toEqual([]);
		const more = page({
			firstScreen: { texts: 11, colors: ['rgb(0, 96, 176)', 'red'], coloured: 1 }
		});
		expect(checkCramming(more, before).map((f) => f.numbers)).toEqual([
			{ texts: 11, before: 10 },
			{ colors: 2, before: 1 }
		]);
	});
});
