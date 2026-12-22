/**
 * The four measured checks of `ui/docs/design.md` section 4, part 1, as pure functions over
 * `PageMeasure`s. Every failure is a P1 of the visual check.
 */
import type { Tolerances } from './config.ts';
import type { Box, Edge, PageMeasure } from './measure.ts';

export type CheckName =
	| 'shared-edges'
	| 'equal-siblings'
	| 'list-rows'
	| 'cut'
	| 'same-width'
	| 'dead-space'
	| 'cramming';

export type Failure = {
	check: CheckName;
	message: string;
	selector: string;
	numbers: Record<string, number | string>;
	/** The offending boxes, outlined in the report's cropped shot. */
	boxes: Box[];
	/** The element the shot scrolls into view, when not `selector` (a cut row's container). */
	anchor?: string;
};

export type Cluster = { at: number; min: number; max: number; members: number[] };

const round = (v: number) => Math.round(v * 10) / 10;

/** Groups sorted values: a value joins the open cluster while within `tol` of its first. */
export function clusterValues(values: number[], tol: number): Cluster[] {
	const clusters: Cluster[] = [];
	const order = values.map((v, i) => ({ v, i })).sort((a, b) => a.v - b.v);
	for (const { v, i } of order) {
		const open = clusters.at(-1);
		if (open && v - open.min <= tol) {
			open.max = v;
			open.members.push(i);
		} else clusters.push({ at: v, min: v, max: v, members: [i] });
	}
	for (const c of clusters) {
		c.at = round(c.members.reduce((s, i) => s + values[i], 0) / c.members.length);
	}
	return clusters;
}

export type EdgeGroup = { side: Edge['side']; frame: Edge['frame']; clusters: Cluster[] };

/** Edge clusters per side and frame kind (page or card), as the report lists them. */
export function edgeGroups(edges: Edge[], t: Tolerances): EdgeGroup[] {
	const groups: EdgeGroup[] = [];
	for (const side of ['left', 'right'] as const) {
		for (const frame of ['page', 'card', 'inset'] as const) {
			const offsets = edges.filter((e) => e.side === side && e.frame === frame);
			groups.push({
				side,
				frame,
				clusters: clusterValues(
					offsets.map((e) => e.offset),
					t.edgeCluster
				)
			});
		}
	}
	return groups;
}

/**
 * Shared edges: a cluster within `nearMiss` px of a busier one (ties go to the smaller offset)
 * fails each of its edges; more left-edge clusters than `maxEdges` fails the page.
 */
export function checkEdges(m: PageMeasure, t: Tolerances, maxEdges: number): Failure[] {
	const failures: Failure[] = [];
	for (const g of edgeGroups(m.edges, t)) {
		const edges = m.edges.filter((e) => e.side === g.side && e.frame === g.frame);
		for (const c of g.clusters) {
			const host = g.clusters.find(
				(d) =>
					d !== c &&
					Math.abs(d.at - c.at) <= t.nearMiss &&
					(d.members.length > c.members.length ||
						(d.members.length === c.members.length && d.at < c.at))
			);
			if (!host) continue;
			for (const i of c.members) {
				const e = edges[i];
				failures.push({
					check: 'shared-edges',
					message:
						`${e.kind} ${g.side} edge sits ${round(e.offset)} px into its ${g.frame}, ` +
						`${round(Math.abs(e.offset - host.at))} px off the ${host.at} px edge ` +
						`${host.members.length} others share`,
					selector: e.selector,
					numbers: { offset: round(e.offset), cluster: host.at, shared: host.members.length },
					boxes: [e.box]
				});
			}
		}
	}
	// Counted per page and per card, a surface in a card sharing its card's insets.
	const lefts = (['page', 'card'] as const).map((frame) => {
		const kinds: Edge['frame'][] = frame === 'page' ? ['page'] : ['card', 'inset'];
		const offsets = m.edges.filter((e) => e.side === 'left' && kinds.includes(e.frame));
		const clusters = clusterValues(
			offsets.map((e) => e.offset),
			t.edgeCluster
		);
		return { frame, clusters };
	});
	const count = lefts.reduce((s, g) => s + g.clusters.length, 0);
	if (count > maxEdges) {
		const list = lefts
			.filter((g) => g.clusters.length)
			.map((g) => {
				const at = g.clusters.map((c) => `${c.at} (${c.members.length})`);
				return `${g.frame}: ${at.join(', ')}`;
			})
			.join('; ');
		failures.push({
			check: 'shared-edges',
			message: `${count} left edges where ${maxEdges} are declared (${list})`,
			selector: m.scope?.selector ?? 'body',
			numbers: { leftEdges: count, declared: maxEdges },
			boxes: m.edges.filter((e) => e.side === 'left').map((e) => e.box)
		});
	}
	return failures;
}

function spread(values: number[]): number {
	return Math.max(...values) - Math.min(...values);
}

/** Equal siblings: cards in one row share top, bottom and height (row-spanning cards: top). */
export function checkSiblings(m: PageMeasure, t: Tolerances): Failure[] {
	const failures: Failure[] = [];
	for (const row of m.rows) {
		const tops = row.cards.map((c) => c.box.y);
		const single = row.cards.filter((c) => !c.spans);
		const bottoms = single.map((c) => c.box.y + c.box.h);
		const heights = single.map((c) => c.box.h);
		const off = {
			top: spread(tops),
			bottom: single.length > 1 ? spread(bottoms) : 0,
			height: single.length > 1 ? spread(heights) : 0
		};
		const bad = Object.entries(off).filter(([, v]) => v > t.sibling);
		if (!bad.length) continue;
		failures.push({
			check: 'equal-siblings',
			message:
				`${row.cards.length} cards in one row differ in ` +
				`${bad.map(([k, v]) => `${k} by ${round(v)} px`).join(', ')}; heights ` +
				row.cards.map((c) => round(c.box.h)).join(', '),
			selector: row.parent.selector,
			numbers: {
				cards: row.cards.length,
				topSpread: round(off.top),
				bottomSpread: round(off.bottom),
				heightSpread: round(off.height),
				heights: row.cards.map((c) => round(c.box.h)).join(' ')
			},
			boxes: row.cards.map((c) => c.box),
			anchor: row.cards[0].selector
		});
	}
	return failures;
}

/** The most common value (ties go to the first seen), after rounding to 0.5 px. */
export function mode(values: number[]): number {
	const counts = new Map<number, number>();
	for (const v of values) {
		const k = Math.round(v * 2) / 2;
		counts.set(k, (counts.get(k) ?? 0) + 1);
	}
	let best = values.length ? Math.round(values[0] * 2) / 2 : 0;
	for (const [k, n] of counts) if (n > (counts.get(best) ?? 0)) best = k;
	return best;
}

/** List rows of one list share a height: the rows off the most common height fail. */
export function checkLists(m: PageMeasure, t: Tolerances): Failure[] {
	const failures: Failure[] = [];
	for (const list of m.lists) {
		const usual = mode(list.rows.map((r) => r.box.h));
		const odd = list.rows.filter((r) => Math.abs(r.box.h - usual) > t.listRow);
		if (!odd.length) continue;
		failures.push({
			check: 'list-rows',
			message:
				`${odd.length} of ${list.rows.length} rows are not ${usual} px tall: ` +
				odd.map((r) => round(r.box.h)).join(', '),
			selector: list.parent.selector,
			numbers: { rows: list.rows.length, odd: odd.length, usual },
			boxes: odd.map((r) => r.box),
			anchor: odd[0].selector
		});
	}
	return failures;
}

/** No card, list row or text is cut part way by an overflowing ancestor. */
export function checkCuts(m: PageMeasure, t: Tolerances): Failure[] {
	return m.cuts
		.filter((c) => c.by > t.cut)
		.map((c) => ({
			check: 'cut' as const,
			message: `cut by ${round(c.by)} px by its container ${c.clipper.selector}`,
			selector: c.item.selector,
			numbers: { by: round(c.by), height: round(c.item.box.h) },
			boxes: [c.item.box, c.clipper.box],
			// Scrolling the cut row into view would scroll its container and hide the cut.
			anchor: c.clipper.selector
		}));
}

/** Dead space: a card whose content box is more than `maxEmpty` empty. */
export function checkDeadSpace(m: PageMeasure, t: Tolerances): Failure[] {
	return m.cards
		.filter((c) => c.empty > t.maxEmpty)
		.map((c) => ({
			check: 'dead-space' as const,
			message:
				`${Math.round(c.empty * 100)}% of the card is empty ` +
				`(limit ${Math.round(t.maxEmpty * 100)}%)`,
			selector: c.item.selector,
			numbers: {
				empty: round(c.empty * 100),
				size: `${round(c.item.box.w)}x${round(c.item.box.h)}`
			},
			boxes: [c.item.box, ...c.content]
		}));
}

export type AppPage = { name: string; fullBleed: boolean; measure: PageMeasure };

/**
 * Same width across pages, per viewport: each page's content and header boxes (left, right,
 * width) against the app's most common values. Full-bleed pages are measured, not compared.
 */
export function checkWidths(pages: AppPage[], t: Tolerances): Map<string, Failure[]> {
	const out = new Map<string, Failure[]>(pages.map((p) => [p.name, []]));
	const compared = pages.filter((p) => !p.fullBleed);
	for (const part of ['content', 'header'] as const) {
		const has = compared.filter((p) => p.measure[part]);
		const usual = {
			left: mode(has.map((p) => p.measure[part]!.box.x)),
			right: mode(has.map((p) => p.measure[part]!.box.x + p.measure[part]!.box.w)),
			width: mode(has.map((p) => p.measure[part]!.box.w))
		};
		for (const p of has) {
			const b = p.measure[part]!.box;
			const mine = { left: b.x, right: b.x + b.w, width: b.w };
			const off = (['left', 'right', 'width'] as const).filter(
				(k) => Math.abs(mine[k] - usual[k]) > t.width
			);
			if (!off.length) continue;
			out.get(p.name)!.push({
				check: 'same-width',
				message:
					`${part} box ${off.map((k) => `${k} ${round(mine[k])} px`).join(', ')} where ` +
					`the app's pages have ${off.map((k) => `${usual[k]} px`).join(', ')}`,
				selector: p.measure[part]!.selector,
				numbers: {
					part,
					left: round(mine.left),
					right: round(mine.right),
					width: round(mine.width),
					usualLeft: usual.left,
					usualRight: usual.right,
					usualWidth: usual.width
				},
				boxes: [b]
			});
		}
	}
	return out;
}

/** Cramming: the first screen holds no more text items or non-grey colours than the original. */
export function checkCramming(after: PageMeasure, before: PageMeasure): Failure[] {
	const failures: Failure[] = [];
	const a = after.firstScreen;
	const b = before.firstScreen;
	if (a.texts > b.texts) {
		failures.push({
			check: 'cramming',
			message: `${a.texts} text items on the first screen where the original has ${b.texts}`,
			selector: 'body',
			numbers: { texts: a.texts, before: b.texts },
			boxes: []
		});
	}
	if (a.colors.length > b.colors.length) {
		const added = a.colors.filter((c) => !b.colors.includes(c));
		failures.push({
			check: 'cramming',
			message:
				`${a.colors.length} non-grey colours on the first screen where the original has ` +
				`${b.colors.length} (new: ${added.join(', ') || 'none'})`,
			selector: 'body',
			numbers: { colors: a.colors.length, before: b.colors.length },
			boxes: []
		});
	}
	return failures;
}

/** Every page-level check of one measure (widths and cramming need other pages). */
export function checkPage(m: PageMeasure, t: Tolerances, maxEdges: number): Failure[] {
	return [
		...checkEdges(m, t, maxEdges),
		...checkSiblings(m, t),
		...checkLists(m, t),
		...checkCuts(m, t),
		...checkDeadSpace(m, t)
	];
}
