/**
 * What the layout check reads from a page's DOM, never from a picture. `measurePage` runs inside
 * the page (`page.evaluate(measurePage, options)`), so it is self-contained: no imports, and
 * every helper is declared in its body.
 */

/** A box in document coordinates (CSS px), measured with the page scrolled to its top. */
export type Box = { x: number; y: number; w: number; h: number };

/** A measured element: a selector that finds it and its border box. */
export type Item = { selector: string; box: Box };

/**
 * An edge content starts or ends on. `offset` is its distance from the same side of its frame
 * (the nearest card around it, or the page scope), so cards in a grid compare as one.
 */
export type Edge = Item & {
	kind: 'content' | 'card';
	side: 'left' | 'right';
	frame: 'page' | 'card';
	offset: number;
};

export type SiblingRow = { parent: Item; cards: (Item & { spans: boolean })[] };
export type ListRows = { parent: Item; rows: Item[] };
export type Cut = { item: Item; clipper: Item; by: number };
export type CardSpace = { item: Item; empty: number; content: Box[] };

export type PageMeasure = {
	url: string;
	viewport: { width: number; height: number };
	scope: Item | null;
	content: Item | null;
	header: Item | null;
	edges: Edge[];
	rows: SiblingRow[];
	lists: ListRows[];
	cuts: Cut[];
	cards: CardSpace[];
	/** Text items, distinct non-grey colours, and elements drawn in one, in the first screen. */
	firstScreen: { texts: number; colors: string[]; coloured: number };
};

export type MeasureOptions = {
	/** The page's content area: every check but the first-screen counts stays inside it. */
	scope: string;
	/** The page header, compared across pages. */
	header: string;
	/** The content column, compared across pages; if null, the smallest box holding the content. */
	content: string | null;
	rightReach: number;
	rowSnap: number;
	gapMerge: number;
	cardMinWidth: number;
	cardMinHeight: number;
	greySaturation: number;
};

export function measurePage(o: MeasureOptions): PageMeasure {
	const vw = window.innerWidth;
	const vh = window.innerHeight;
	const scope = document.querySelector<HTMLElement>(o.scope) ?? document.body;

	function box(r: DOMRect): Box {
		return { x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height };
	}

	function selectorOf(el: Element): string {
		const parts: string[] = [];
		let node: Element | null = el;
		while (node && node !== document.documentElement) {
			const at: Element = node;
			let part = at.tagName.toLowerCase();
			const named = ['data-testid', 'data-tile', 'data-card', 'aria-label'].find((a) =>
				at.hasAttribute(a)
			);
			if (at.id) part = `#${CSS.escape(at.id)}`;
			else if (named) part += `[${named}="${CSS.escape(at.getAttribute(named) ?? '')}"]`;
			else {
				const plain = [...at.classList].filter((c) => /^[a-zA-Z_-][\w-]*$/.test(c));
				part += plain
					.slice(0, 2)
					.map((c) => `.${c}`)
					.join('');
				const same = at.parentElement
					? [...at.parentElement.children].filter((c) => c.tagName === at.tagName)
					: [];
				if (same.length > 1) part += `:nth-of-type(${same.indexOf(at) + 1})`;
			}
			parts.unshift(part);
			const sel = parts.join(' > ');
			if (at.id || document.querySelectorAll(sel).length === 1) return sel;
			node = at.parentElement;
		}
		return parts.join(' > ');
	}

	function item(el: Element): Item {
		return { selector: selectorOf(el), box: box(el.getBoundingClientRect()) };
	}

	const styles = new Map<Element, CSSStyleDeclaration>();
	function styleOf(el: Element): CSSStyleDeclaration {
		let s = styles.get(el);
		if (!s) styles.set(el, (s = getComputedStyle(el)));
		return s;
	}

	/**
	 * The page's own scroller: around the scope, or a pane from near the top of the window to
	 * its bottom. What lies below its fold is scrolled to, not cropped or cut.
	 */
	function pageScroller(p: Element): boolean {
		const r = p.getBoundingClientRect();
		const pane = r.top < vh / 4 && r.bottom >= vh - 2 && r.width >= vw / 2;
		return p.contains(scope) || (pane && /auto|scroll/.test(styleOf(p).overflowY));
	}

	/** Drawn and not cropped away whole by an overflowing ancestor (a stack's other cards). */
	function shown(el: Element): boolean {
		const r = el.getBoundingClientRect();
		// One pixel or less: nothing to see (a screen-reader-only label).
		if (r.width <= 1 || r.height <= 1) return false;
		if (!el.checkVisibility({ opacityProperty: true, visibilityProperty: true })) return false;
		for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
			const s = styleOf(p);
			if (s.overflowX === 'visible' && s.overflowY === 'visible') continue;
			if (pageScroller(p)) break;
			const c = p.getBoundingClientRect();
			if (r.right <= c.left || r.left >= c.right || r.bottom <= c.top || r.top >= c.bottom) {
				return false;
			}
		}
		return true;
	}

	// Any CSS colour (rgb, oklch, color-mix, ...) as 8-bit RGBA, read back from a 1 px canvas.
	const pen = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
	const rgbaCache = new Map<string, number[]>();
	function rgba(color: string): number[] {
		let c = rgbaCache.get(color);
		if (!c) {
			pen.clearRect(0, 0, 1, 1);
			pen.fillStyle = '#000';
			pen.fillStyle = color;
			pen.fillRect(0, 0, 1, 1);
			const [r, g, b, a] = pen.getImageData(0, 0, 1, 1).data;
			rgbaCache.set(color, (c = [r, g, b, a / 255]));
		}
		return c;
	}

	function alpha(color: string): number {
		return rgba(color)[3];
	}

	function painted(s: CSSStyleDeclaration): boolean {
		const sides = ['Top', 'Right', 'Bottom', 'Left'] as const;
		const framed = sides.every(
			(side) =>
				parseFloat(s.getPropertyValue(`border-${side.toLowerCase()}-width`)) > 0 &&
				alpha(s.getPropertyValue(`border-${side.toLowerCase()}-color`)) > 0
		);
		return alpha(s.backgroundColor) > 0 || framed || s.boxShadow !== 'none';
	}

	const CONTROL = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);
	const CONTROL_ROLES = new Set(['button', 'tab', 'switch', 'checkbox', 'radio', 'combobox']);
	const MEDIA = new Set(['IMG', 'CANVAS', 'VIDEO']);

	function isControl(el: Element): boolean {
		return CONTROL.has(el.tagName) || CONTROL_ROLES.has(el.getAttribute('role') ?? '');
	}

	// One pass over the scope sorts every shown element into the roles the checks read.
	const cards = new Set<HTMLElement>();
	const chips = new Set<HTMLElement>();
	const texts: HTMLElement[] = [];
	const media: Element[] = [];
	const all = [scope, ...scope.querySelectorAll<HTMLElement>('*')].filter(shown);
	for (const el of all) {
		if (el instanceof SVGElement) {
			if (el.tagName === 'svg' && !el.parentElement?.closest('svg')) media.push(el);
			continue;
		}
		if (MEDIA.has(el.tagName)) media.push(el);
		const s = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		if (el !== scope && painted(s)) {
			const big = r.width >= o.cardMinWidth && r.height >= o.cardMinHeight;
			// A clickable card (a link, a tile with role button) is still a card.
			if (big && !CONTROL.has(el.tagName)) cards.add(el);
			else chips.add(el);
		} else if (isControl(el)) chips.add(el);
		const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
		if (own) texts.push(el);
	}

	function frameOf(el: Element): HTMLElement {
		for (let p = el.parentElement; p && p !== scope; p = p.parentElement) {
			if (cards.has(p)) return p;
		}
		return scope;
	}

	function textBox(el: HTMLElement): DOMRect {
		const range = document.createRange();
		let rect: DOMRect | null = null;
		for (const n of el.childNodes) {
			if (n.nodeType !== 3 || !n.textContent?.trim()) continue;
			range.selectNodeContents(n);
			const r = range.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			rect = rect
				? new DOMRect(
						Math.min(rect.left, r.left),
						Math.min(rect.top, r.top),
						Math.max(rect.right, r.right) - Math.min(rect.left, r.left),
						Math.max(rect.bottom, r.bottom) - Math.min(rect.top, r.top)
					)
				: r;
		}
		return rect ?? el.getBoundingClientRect();
	}

	/** The outermost chip or control around `el` inside its frame: its text lines up as one box. */
	function chipOf(el: Element): HTMLElement | null {
		let found: HTMLElement | null = null;
		for (let p: Element | null = el; p && p !== scope; p = p.parentElement) {
			if (cards.has(p as HTMLElement)) break;
			if (chips.has(p as HTMLElement)) found = p as HTMLElement;
		}
		return found;
	}

	// The things content is laid out from: text (or the chip or control around it), media, cards.
	type Piece = { el: Element; rect: DOMRect; kind: 'content' | 'card'; frame: HTMLElement };
	const pieces: Piece[] = [];
	const seen = new Set<Element>();
	for (const el of texts) {
		const chip = chipOf(el);
		if (chip) {
			if (seen.has(chip)) continue;
			seen.add(chip);
			pieces.push({
				el: chip,
				rect: chip.getBoundingClientRect(),
				kind: 'content',
				frame: frameOf(chip)
			});
		} else pieces.push({ el, rect: textBox(el), kind: 'content', frame: frameOf(el) });
	}
	for (const el of media) {
		if (chipOf(el)) continue;
		pieces.push({ el, rect: el.getBoundingClientRect(), kind: 'content', frame: frameOf(el) });
	}
	for (const el of cards) {
		pieces.push({ el, rect: el.getBoundingClientRect(), kind: 'card', frame: frameOf(el) });
	}

	function sameLine(a: DOMRect, b: DOMRect): boolean {
		const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
		return overlap > 0.5 * Math.min(a.height, b.height);
	}

	function centered(p: Piece): boolean {
		const f = p.frame.getBoundingClientRect();
		const left = p.rect.left - f.left;
		const right = f.right - p.rect.right;
		if (p.kind === 'content' && getComputedStyle(p.el).textAlign === 'center') return true;
		return left > 24 && Math.abs(left - right) <= 2;
	}

	// A piece starts a line when nothing in its frame sits to its left on that line, and ends one
	// on the right when nothing follows it and it reaches near the frame's right edge.
	const edges: Edge[] = [];
	for (const p of pieces) {
		if (centered(p)) continue;
		const mates = pieces.filter((q) => q !== p && q.frame === p.frame);
		const line = mates.filter((q) => sameLine(p.rect, q.rect));
		const f = p.frame.getBoundingClientRect();
		const frame = p.frame === scope ? 'page' : 'card';
		const base = { ...item(p.el), box: box(p.rect), kind: p.kind, frame } as const;
		if (!line.some((q) => q.rect.right <= p.rect.left + 1)) {
			edges.push({ ...base, side: 'left', offset: p.rect.left - f.left });
		}
		const last = !line.some((q) => q.rect.left >= p.rect.right - 1);
		if (last && f.right - p.rect.right <= o.rightReach) {
			edges.push({ ...base, side: 'right', offset: f.right - p.rect.right });
		}
	}

	// Rows of cards side by side: children of one flex row or grid that are cards, or columns
	// stacking cards (measured by the cards they hold, from the first one's top to the last's
	// bottom, so two columns of different length show as cards of different height).
	function cardsBox(el: Element): DOMRect | null {
		if (cards.has(el as HTMLElement)) return el.getBoundingClientRect();
		const held = [...cards].filter((c) => el.contains(c) && frameOf(c) === frameOf(el));
		if (!held.length) return null;
		const rs = held.map((c) => c.getBoundingClientRect());
		const top = Math.min(...rs.map((r) => r.top));
		const left = Math.min(...rs.map((r) => r.left));
		const bottom = Math.max(...rs.map((r) => r.bottom));
		const right = Math.max(...rs.map((r) => r.right));
		return new DOMRect(left, top, right - left, bottom - top);
	}

	const rows: SiblingRow[] = [];
	for (const el of all) {
		if (el instanceof SVGElement || el.children.length < 2) continue;
		const s = getComputedStyle(el);
		const flexRow = s.display.includes('flex') && s.flexDirection.startsWith('row');
		if (!flexRow && !s.display.includes('grid')) continue;
		const sorted = [...el.children]
			.filter(shown)
			.map((c) => ({ el: c, rect: cardsBox(c) }))
			.filter((k): k is { el: Element; rect: DOMRect } => k.rect !== null)
			.sort((a, b) => a.rect.top - b.rect.top);
		const groups: (typeof sorted)[] = [];
		for (const k of sorted) {
			const g = groups.at(-1);
			const lead = g?.[0].rect;
			if (g && lead && (k.rect.top - lead.top <= o.rowSnap || sameLine(lead, k.rect))) g.push(k);
			else groups.push([k]);
		}
		for (const g of groups.filter((g) => g.length > 1)) {
			rows.push({
				parent: item(el),
				cards: g.map((k) => ({
					selector: selectorOf(k.el),
					box: box(k.rect),
					spans: /span\s*([2-9]|\d\d)/.test(getComputedStyle(k.el).gridRowEnd)
				}))
			});
		}
	}

	// Lists: semantic ones, and runs of three or more look-alike children stacked in a column.
	const lists: ListRows[] = [];
	const rowEls = new Set<Element>();
	const ROW_OF: Record<string, string> = {
		UL: ':scope > li',
		OL: ':scope > li',
		TBODY: ':scope > tr'
	};
	for (const el of all) {
		if (el instanceof SVGElement) continue;
		const role = el.getAttribute('role') ?? '';
		let rowSel = ROW_OF[el.tagName] ?? null;
		if (['list', 'listbox'].includes(role)) rowSel = ':scope > [role="listitem"], :scope > li';
		if (['rowgroup', 'grid', 'table'].includes(role)) rowSel = ':scope > [role="row"]';
		let kids = rowSel ? [...el.querySelectorAll(rowSel)] : [];
		if (!rowSel) {
			const children = [...el.children].filter(shown);
			const look = (c: Element) => `${c.tagName}|${c.className}`;
			const alike = children.every((c) => look(c) === look(children[0]));
			const stacked = children.every((c, i) => {
				const r = c.getBoundingClientRect();
				const prev = i ? children[i - 1].getBoundingClientRect() : null;
				return r.height <= 120 && (!prev || r.top >= prev.bottom - 1);
			});
			if (children.length >= 3 && alike && stacked) kids = children;
		}
		// An expanded row, or one holding a list of its own, is a different kind of row.
		kids = kids.filter(
			(k) =>
				shown(k) &&
				k.getAttribute('aria-hidden') !== 'true' &&
				k.textContent?.trim() &&
				!k.querySelector('[aria-expanded="true"], ul, ol, table, [role="list"]')
		);
		if (kids.length < 2) continue;
		lists.push({ parent: item(el), rows: kids.map(item) });
		for (const k of kids) rowEls.add(k);
	}

	// Cuts: a card, list row or text whose box an overflowing ancestor crops part way, top or
	// bottom. Only the outermost cut element against each clipper is kept.
	const cuts: Cut[] = [];
	const cutSeen: { el: Element; clipper: Element }[] = [];
	const candidates = all.filter(
		(el) => cards.has(el) || rowEls.has(el) || texts.includes(el as HTMLElement)
	);
	for (const el of candidates) {
		const r = el.getBoundingClientRect();
		for (let p = el.parentElement; p && p !== document.body; p = p.parentElement) {
			const s = getComputedStyle(p);
			if (s.overflowY === 'visible' && s.overflow === 'visible') continue;
			if (pageScroller(p)) break;
			const pr = p.getBoundingClientRect();
			const top = pr.top + p.clientTop;
			const bottom = top + p.clientHeight;
			const byBottom = r.bottom - bottom;
			const byTop = top - r.top;
			// A window about one item tall (a rolling digit, a clamped line) crops by design.
			const partly = r.bottom > top && r.top < bottom && p.clientHeight >= 2 * r.height;
			const by = Math.max(byBottom, byTop);
			if (partly && by > 1 && !cutSeen.some((c) => c.clipper === p && c.el.contains(el))) {
				cutSeen.push({ el, clipper: p });
				cuts.push({ item: item(el), clipper: item(p), by });
			}
			break;
		}
	}

	// Empty share of each card: the share of its content box's height that no row of content
	// fills. Only height: a short label in a wide card is ragged text, not dead space.
	const cardSpace: CardSpace[] = [];
	for (const el of cards) {
		const s = getComputedStyle(el);
		const r = el.getBoundingClientRect();
		const px = (k: string) => parseFloat(s.getPropertyValue(k)) || 0;
		const inner = new DOMRect(
			r.left + px('border-left-width') + px('padding-left'),
			r.top + px('border-top-width') + px('padding-top'),
			r.width -
				px('border-left-width') -
				px('padding-left') -
				px('padding-right') -
				px('border-right-width'),
			r.height -
				px('border-top-width') -
				px('padding-top') -
				px('padding-bottom') -
				px('border-bottom-width')
		);
		if (inner.width <= 0 || inner.height <= 0) continue;
		const leaves: DOMRect[] = [];
		for (const p of pieces) {
			if (p.el === el || !el.contains(p.el)) continue;
			if (p.kind === 'card' && p.frame !== el) continue;
			if (p.kind === 'content' && p.frame !== el && cards.has(p.frame)) continue;
			// Content in a list row fills the row: the gaps between a list's lines are not empty.
			let rect = p.rect;
			for (let a: Element | null = p.el; a && a !== el; a = a.parentElement) {
				if (rowEls.has(a)) rect = a.getBoundingClientRect();
			}
			const left = Math.max(rect.left, inner.left);
			const top = Math.max(rect.top, inner.top);
			const right = Math.min(rect.right, inner.right);
			const bottom = Math.min(rect.bottom, inner.bottom);
			if (right > left && bottom > top)
				leaves.push(new DOMRect(left, top, right - left, bottom - top));
		}
		leaves.sort((a, b) => a.top - b.top);
		const bands: { top: number; bottom: number; left: number; right: number }[] = [];
		for (const l of leaves) {
			const b = bands.at(-1);
			if (b && l.top <= b.bottom + o.gapMerge) {
				b.bottom = Math.max(b.bottom, l.bottom);
				b.left = Math.min(b.left, l.left);
				b.right = Math.max(b.right, l.right);
			} else bands.push({ top: l.top, bottom: l.bottom, left: l.left, right: l.right });
		}
		const covered = bands.reduce((sum, b) => sum + b.bottom - b.top, 0);
		cardSpace.push({
			item: item(el),
			empty: 1 - covered / inner.height,
			content: bands.map((b) => box(new DOMRect(b.left, b.top, b.right - b.left, b.bottom - b.top)))
		});
	}

	// The first screen, over the whole document: text items and distinct non-grey colours.
	function onScreen(el: Element): boolean {
		const r = el.getBoundingClientRect();
		return r.bottom > 0 && r.right > 0 && r.top < vh && r.left < vw;
	}

	function hue(color: string): string | null {
		const [r, g, b, a] = rgba(color);
		if (a < 0.15) return null;
		const max = Math.max(r, g, b) / 255;
		const min = Math.min(r, g, b) / 255;
		const light = (max + min) / 2;
		const sat = max === min ? 0 : (max - min) / (1 - Math.abs(2 * light - 1));
		if (sat < o.greySaturation || light < 0.08 || light > 0.97) return null;
		const q = (v: number) => Math.round(v / 16) * 16;
		return `rgb(${q(r)}, ${q(g)}, ${q(b)})`;
	}

	const everything = [...document.body.querySelectorAll('*')].filter(
		(el) => onScreen(el) && shown(el)
	);
	const colors = new Set<string>();
	let screenTexts = 0;
	let coloured = 0;
	for (const el of everything) {
		const s = getComputedStyle(el);
		const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
		if (own) screenTexts += 1;
		const found = [own ? s.color : '', s.backgroundColor];
		for (const side of ['top', 'right', 'bottom', 'left']) {
			if (parseFloat(s.getPropertyValue(`border-${side}-width`)) > 0) {
				found.push(s.getPropertyValue(`border-${side}-color`));
			}
		}
		if (el instanceof SVGElement) found.push(s.fill, s.stroke);
		let tinted = false;
		for (const c of found) {
			const h = c && hue(c);
			if (h) colors.add(h);
			tinted ||= Boolean(h);
		}
		if (tinted) coloured += 1;
	}

	// The page header, and the content column: the given selector, else the smallest element
	// holding every piece of content outside the header.
	const headerEl =
		[...scope.querySelectorAll(o.header)].find(shown) ??
		[...document.querySelectorAll(o.header)].find(shown) ??
		null;
	let column: Element | null = o.content ? document.querySelector(o.content) : null;
	if (!o.content) {
		for (const p of pieces) {
			if (headerEl?.contains(p.el)) continue;
			if (!column) column = p.el;
			while (column && !column.contains(p.el)) column = column.parentElement;
		}
		// Content all inside one card spans that card, not the card's inset.
		for (let a = column; a && a !== scope; a = a.parentElement) {
			if (cards.has(a as HTMLElement)) column = a;
		}
	}
	let content: Item | null = null;
	if (column) {
		const s = getComputedStyle(column);
		const r = column.getBoundingClientRect();
		const px = (k: string) => parseFloat(s.getPropertyValue(k)) || 0;
		const left = r.left + px('border-left-width') + px('padding-left');
		const right = r.right - px('border-right-width') - px('padding-right');
		const inner = new DOMRect(left, r.top, right - left, r.height);
		content = { selector: selectorOf(column), box: box(inner) };
	}

	return {
		url: location.href,
		viewport: { width: vw, height: vh },
		scope: item(scope),
		content,
		header: headerEl ? item(headerEl) : null,
		edges,
		rows,
		lists,
		cuts,
		cards: cardSpace,
		firstScreen: { texts: screenTexts, colors: [...colors].sort(), coloured }
	};
}
