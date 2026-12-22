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
	/** `inset`: a surface inside a card (a code block, a callout), which keeps its own inset. */
	frame: 'page' | 'card' | 'inset';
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
	const found = document.querySelector<HTMLElement>(o.scope);
	if (!found) throw new Error(`layout-check: no element matches the scope "${o.scope}"`);
	const scope = found;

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
	 * The page's own scroller: one that scrolls and holds the scope, or a scrolling pane from near
	 * the top of the window to its bottom (a page, or a split view's list). What lies below its
	 * fold is scrolled to, not cut. A scroller inside a card stops short of the window's bottom.
	 */
	function pageScroller(p: Element): boolean {
		if (!/auto|scroll/.test(styleOf(p).overflowY)) return false;
		if (p.contains(scope)) return true;
		// A pane runs from near the window's top to within a page's padding of its bottom, and
		// ends there (a box running past the window is a page's card, not a pane). It is the
		// scroller, or a box it grows to fill or the card around it (a pager or footer below it).
		const pane = (e: Element) => {
			const r = e.getBoundingClientRect();
			return r.top < vh / 4 && r.bottom >= vh - 48 && r.bottom <= vh + 1;
		};
		for (let e: Element | null = p; e;) {
			if (pane(e)) return true;
			const up: Element | null = e.parentElement;
			if (!up || e === scope) return false;
			const u = styleOf(up);
			const column = u.display.includes('flex') && u.flexDirection.startsWith('column');
			const grows: boolean = column && parseFloat(styleOf(e).flexGrow) > 0;
			e = grows || painted(u) ? up : null;
		}
		return false;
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
		// A resting ring is a shadow in a transparent colour.
		const colours = s.boxShadow.match(/[a-z-]+\([^)]*\)|#[0-9a-f]+/gi) ?? [];
		const shadow = s.boxShadow !== 'none' && colours.some((c) => alpha(c) > 0);
		return alpha(s.backgroundColor) > 0 || s.backgroundImage !== 'none' || framed || shadow;
	}

	const CONTROL = new Set(['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA']);
	const CONTROL_ROLES = new Set(['button', 'tab', 'switch', 'checkbox', 'radio', 'combobox']);
	const MEDIA = new Set(['IMG', 'CANVAS', 'VIDEO', 'IFRAME', 'EMBED']);
	const ROW_ROLES = new Set(['row', 'option', 'gridcell', 'cell', 'treeitem', 'menuitem']);

	function isControl(el: Element): boolean {
		return CONTROL.has(el.tagName) || CONTROL_ROLES.has(el.getAttribute('role') ?? '');
	}

	/** The boxes an element lays out: its children, through `display: contents` wrappers. */
	function laidOut(el: Element): Element[] {
		return [...el.children].flatMap((c) => (styleOf(c).display === 'contents' ? laidOut(c) : [c]));
	}

	/** The nearest ancestor that lays out boxes (not an inline run, not a contents wrapper). */
	function container(el: Element): Element | null {
		let c = el.parentElement;
		while (c && /^(inline|contents)$/.test(styleOf(c).display)) c = c.parentElement;
		return c;
	}

	function contentBox(el: Element): DOMRect {
		const s = styleOf(el);
		const r = el.getBoundingClientRect();
		const left = r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft);
		const right = r.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight);
		return new DOMRect(left, r.top, right - left, r.height);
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
		const s = getComputedStyle(el);
		// A picture drawn as a background (a cover) with no text over it is media too.
		const cover = s.backgroundImage.includes('url(') && !el.textContent?.trim();
		if (MEDIA.has(el.tagName) || cover) media.push(el);
		const r = el.getBoundingClientRect();
		// A painted row or cell (a stripe, the selected row) highlights its text, and a painted run
		// in a paragraph (inline code) is part of the paragraph: neither is a box of its own.
		const row = ['TR', 'TD', 'TH'].includes(el.tagName) || s.display.startsWith('table');
		const highlight = row || ROW_ROLES.has(el.getAttribute('role') ?? '');
		if (el !== scope && !highlight && s.display !== 'inline' && painted(s)) {
			const big = r.width >= o.cardMinWidth && r.height >= o.cardMinHeight;
			// A clickable card (a link, a tile with role button) is still a card.
			if (big && !CONTROL.has(el.tagName)) cards.add(el);
			else chips.add(el);
		} else if (isControl(el)) chips.add(el);
		const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
		if (own) texts.push(el);
	}
	// A painted box whose only text is laid over it (a thumbnail with its duration) is a picture.
	const laidOver = (t: Element, box: Element) => {
		for (let a: Element | null = t; a && a !== box; a = a.parentElement) {
			if (/absolute|fixed/.test(styleOf(a).position)) return true;
		}
		return false;
	};
	for (const el of [...cards]) {
		if (texts.some((t) => el.contains(t) && !laidOver(t, el))) continue;
		cards.delete(el);
		media.push(el);
	}

	function frameOf(el: Element): HTMLElement {
		for (let p = el.parentElement; p && p !== scope; p = p.parentElement) {
			if (cards.has(p)) return p;
		}
		return scope;
	}

	/** The box of a block's text, each line its full line height (the leading is not a gap). */
	function textBox(el: HTMLElement, nodes: Text[]): DOMRect {
		const range = document.createRange();
		let rect: DOMRect | null = null;
		let line = 0;
		for (const n of nodes) {
			range.selectNodeContents(n);
			const r = range.getBoundingClientRect();
			if (r.width === 0 && r.height === 0) continue;
			line ||= range.getClientRects()[0]?.height ?? r.height;
			rect = rect
				? new DOMRect(
						Math.min(rect.left, r.left),
						Math.min(rect.top, r.top),
						Math.max(rect.right, r.right) - Math.min(rect.left, r.left),
						Math.max(rect.bottom, r.bottom) - Math.min(rect.top, r.top)
					)
				: r;
		}
		if (!rect) return el.getBoundingClientRect();
		const s = styleOf(el);
		const lh = parseFloat(s.lineHeight) || 1.2 * parseFloat(s.fontSize);
		const pad = Math.max(0, (lh - line) / 2);
		return new DOMRect(rect.left, rect.top - pad, rect.width, rect.height + 2 * pad);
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

	// The things content is laid out from: text blocks (or the chip or control around the text),
	// chips and controls with no text (an input, a status dot), media, cards. A card's own text
	// is framed by that card.
	type Piece = {
		el: Element;
		rect: DOMRect;
		kind: 'content' | 'card';
		frame: HTMLElement;
		chip: boolean;
		ragged: boolean;
		marker: boolean;
	};
	const ownFrame = (el: Element) =>
		cards.has(el as HTMLElement) ? (el as HTMLElement) : frameOf(el);
	const pieces: Piece[] = [];
	const seen = new Set<Element>();
	const blocks = new Map<HTMLElement, Text[]>();
	for (const el of texts) {
		const chip = chipOf(el);
		if (chip) {
			if (seen.has(chip)) continue;
			seen.add(chip);
			const rect = chip.getBoundingClientRect();
			pieces.push({
				el: chip,
				rect,
				kind: 'content',
				frame: frameOf(chip),
				chip: true,
				ragged: false,
				marker: false
			});
			continue;
		}
		// A run inside a paragraph (a link, code, bold) is part of the paragraph's text.
		let block = el;
		while (block !== scope && styleOf(block).display === 'inline' && block.parentElement) {
			block = block.parentElement;
		}
		const nodes = [...el.childNodes].filter(
			(n): n is Text => n.nodeType === 3 && Boolean(n.textContent?.trim())
		);
		blocks.set(block, [...(blocks.get(block) ?? []), ...nodes]);
	}
	for (const [el, nodes] of blocks) {
		const rect = textBox(el, nodes);
		// Left-aligned text that does not fill its box ends where its words run out, not on an edge.
		const s = styleOf(el);
		const r = el.getBoundingClientRect();
		const end = r.right - parseFloat(s.paddingRight) - parseFloat(s.borderRightWidth);
		const lines = rect.height / (parseFloat(s.lineHeight) || 1.2 * parseFloat(s.fontSize));
		const ragged = !/right|end/.test(s.textAlign) && (end - rect.right > 1 || lines > 1.5);
		const frame = ownFrame(el);
		pieces.push({ el, rect, kind: 'content', frame, chip: false, ragged, marker: false });
	}
	for (const el of chips) {
		if (seen.has(el) || chipOf(el) !== el) continue;
		let rect = el.getBoundingClientRect();
		// A rule or hairline a few px thick is decoration, not content.
		if (rect.width < 4 || rect.height < 4) continue;
		// A control with no box of its own (a ghost icon button) shows only its icon.
		const icons = media.filter((m) => el.contains(m)).map((m) => m.getBoundingClientRect());
		if (!painted(styleOf(el)) && icons.length) {
			const left = Math.min(...icons.map((r) => r.left));
			const top = Math.min(...icons.map((r) => r.top));
			const right = Math.max(...icons.map((r) => r.right));
			const bottom = Math.max(...icons.map((r) => r.bottom));
			rect = new DOMRect(left, top, right - left, bottom - top);
		}
		// A marker (a status dot) is centred in its slot: it is content beside its text, not an edge.
		const marker = rect.width < 16 && rect.height < 16;
		const frame = frameOf(el);
		pieces.push({ el, rect, kind: 'content', frame, chip: true, ragged: false, marker });
	}
	for (const el of media) {
		if (chipOf(el)) continue;
		const rect = el.getBoundingClientRect();
		const frame = ownFrame(el);
		pieces.push({ el, rect, kind: 'content', frame, chip: false, ragged: false, marker: false });
	}
	for (const el of cards) {
		const rect = el.getBoundingClientRect();
		const frame = frameOf(el);
		pieces.push({ el, rect, kind: 'card', frame, chip: false, ragged: false, marker: false });
	}

	function sameLine(a: DOMRect, b: DOMRect): boolean {
		const overlap = Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top);
		return overlap > 0.5 * Math.min(a.height, b.height);
	}

	/**
	 * Centred on purpose: centred text, or a box well under half its container's width sitting
	 * evenly inside it (an empty state's icon). A box that fills its container is judged by
	 * the container. A control's own text is centred inside it, which says nothing of the control.
	 */
	function centered(p: Piece): boolean {
		const text = p.kind === 'content' && !p.chip;
		if (text && styleOf(p.el).textAlign === 'center') return true;
		let b = p.rect;
		for (let c = text ? p.el : p.el.parentElement; c; c = c.parentElement) {
			const s = styleOf(c);
			const r = c.getBoundingClientRect();
			const inLeft = r.left + parseFloat(s.borderLeftWidth) + parseFloat(s.paddingLeft);
			const inRight = r.right - parseFloat(s.borderRightWidth) - parseFloat(s.paddingRight);
			const left = b.left - inLeft;
			const right = inRight - b.right;
			if (left > 1 || right > 1) {
				return Math.abs(left - right) <= 2 && b.width < 0.5 * (inRight - inLeft);
			}
			if (c === p.frame) return false;
			b = r;
		}
		return false;
	}

	/**
	 * Whether layout, not the length of its words, puts a piece's right side where it is: it ends
	 * on its container's right (right-aligned, pushed right, or filling a container that does).
	 */
	function pinnedRight(p: Piece): boolean {
		let b = p.rect;
		const text = p.kind === 'content' && !p.chip;
		// The element whose box `b` is (none for a text box): its right margin is set on purpose,
		// and a box placed absolutely is placed where it is.
		let at: Element | null = text ? null : p.el;
		for (let c = text ? p.el : container(p.el); c; c = container(c)) {
			const s = at ? styleOf(at) : null;
			// Placed against its frame (a card's menu button), not over an image inside it.
			if (s && s.position === 'fixed') return true;
			if (s && s.position === 'absolute') return (at as HTMLElement).offsetParent === p.frame;
			const margin = s ? parseFloat(s.marginRight) || 0 : 0;
			const inner = contentBox(c);
			if (inner.right - b.right - margin > 1) return false;
			if (b.left - inner.left > 1 || c === p.frame) return true;
			b = c.getBoundingClientRect();
			at = c;
		}
		return true;
	}

	// A piece starts a line when nothing in its frame sits to its left on that line, and ends one
	// on the right when nothing follows it, layout pins it there, and it is near the frame's side.
	const edges: Edge[] = [];
	for (const p of pieces) {
		if (p.marker || centered(p)) continue;
		const mates = pieces.filter((q) => q !== p && q.frame === p.frame);
		const line = mates.filter((q) => sameLine(p.rect, q.rect));
		const f = p.frame.getBoundingClientRect();
		const frame = p.frame === scope ? 'page' : frameOf(p.frame) === scope ? 'card' : 'inset';
		const base = { ...item(p.el), box: box(p.rect), kind: p.kind, frame } as const;
		if (!line.some((q) => q.rect.right <= p.rect.left + 1)) {
			edges.push({ ...base, side: 'left', offset: p.rect.left - f.left });
		}
		const last = !line.some((q) => q.rect.left >= p.rect.right - 1);
		const near = f.right - p.rect.right <= o.rightReach;
		if (last && near && !p.ragged && pinnedRight(p)) {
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
		// A row that does not wrap is one row whatever its children's tops.
		const oneRow = flexRow && s.flexWrap === 'nowrap';
		const sorted = laidOut(el)
			.filter(shown)
			.map((c) => {
				const g = styleOf(c);
				const span = /span\s*([2-9]|\d\d)/.test(`${g.gridRowStart} ${g.gridRowEnd}`);
				const spans = span || parseInt(g.gridRowEnd) - parseInt(g.gridRowStart) >= 2;
				return { el: c, rect: cardsBox(c), spans };
			})
			.filter((k): k is { el: Element; rect: DOMRect; spans: boolean } => k.rect !== null)
			.sort((a, b) => a.rect.top - b.rect.top);
		// A row is the cards that start with its first, or share a line with one that spans no rows.
		// A card another card starts beside, part way down, spans rows (named areas included).
		for (const k of sorted) {
			const top = k.rect.top + o.rowSnap;
			const bottom = k.rect.bottom - o.rowSnap;
			k.spans ||= sorted.some((m) => m.rect.top > top && m.rect.top < bottom);
		}
		const groups: (typeof sorted)[] = [];
		for (const k of sorted) {
			const g = groups.at(-1);
			const ref = g?.find((m) => !m.spans);
			const near = g && k.rect.top - g[0].rect.top <= o.rowSnap;
			const line = ref && !k.spans && sameLine(ref.rect, k.rect);
			if (g && (oneRow || near || line)) g.push(k);
			else groups.push([k]);
		}
		// A sidebar's navigation sits beside the page's cards, not among them (a card holding a
		// pager's nav is still a card).
		const nav = (k: { el: Element }) =>
			k.el.matches('nav, aside, [role="navigation"]') ||
			(!cards.has(k.el as HTMLElement) && k.el.matches(':has(> nav, > aside)'));
		for (const g of groups.filter((g) => g.length > 1 && !g.some(nav))) {
			rows.push({
				parent: item(el),
				cards: g.map((k) => ({ selector: selectorOf(k.el), box: box(k.rect), spans: k.spans }))
			});
		}
	}

	// Lists: semantic ones, and runs of three or more look-alike children stacked in a column.
	const lists: ListRows[] = [];
	const rowEls = new Set<Element>();
	// Prose (paragraphs, headings) stacks too, but its blocks differ in length by nature.
	const PROSE = new Set(['P', 'H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'BLOCKQUOTE', 'PRE', 'LABEL']);
	const ROW_OF: Record<string, string> = {
		UL: ':scope > li',
		OL: ':scope > li',
		TBODY: ':scope > tr'
	};
	// Rows also hold the same parts (a card's header and body are not two rows), and share
	// classes: one row's hold the other's, as a selected row adds a modifier. A component's
	// scoping class (svelte-abc123) is on every element it styles.
	const classes = (c: Element) => [...c.classList].filter((k) => !/^svelte-/.test(k));
	const shape = (c: Element) => [...c.children].map((k) => k.tagName).join();
	function alike(a: Element, c: Element): boolean {
		const [x, y] = [classes(a), classes(c)];
		const within = (u: string[], v: string[]) => u.every((k) => v.includes(k));
		const shared = x.length && y.length ? x.some((k) => y.includes(k)) : !x.length && !y.length;
		const nested = within(x, y) || within(y, x);
		return c.tagName === a.tagName && shared && nested && shape(c) === shape(a);
	}
	// A look-alike child can be a row: not prose, a section, a card or a form field, and marked
	// as a row: a link or button, a role, a rule between rows, or a class of its own (a list's
	// rows are styled as rows; a page's plain blocks are not).
	const BLOCKS = new Set(['SECTION', 'ARTICLE', 'FIELDSET', 'DL', 'FORM', 'HEADER', 'FOOTER']);
	const rowish = (c: Element) =>
		!PROSE.has(c.tagName) &&
		!BLOCKS.has(c.tagName) &&
		!cards.has(c as HTMLElement) &&
		!c.querySelector('input, select, textarea') &&
		c.getBoundingClientRect().height <= 120 &&
		(['A', 'BUTTON'].includes(c.tagName) ||
			c.hasAttribute('role') ||
			parseFloat(styleOf(c).borderBottomWidth) > 0 ||
			parseFloat(styleOf(c).borderTopWidth) > 0 ||
			classes(c).length > 0);
	for (const el of all) {
		if (el instanceof SVGElement) continue;
		const role = el.getAttribute('role') ?? '';
		let rowSel = ROW_OF[el.tagName] ?? null;
		if (['list', 'listbox'].includes(role)) rowSel = ':scope > [role="listitem"], :scope > li';
		if (['rowgroup', 'grid', 'table'].includes(role)) rowSel = ':scope > [role="row"]';
		const children = (rowSel ? [...el.querySelectorAll(rowSel)] : laidOut(el)).filter(shown);
		// Rows stack in one column (a grid of cards is a card row), and are not a bulleted list,
		// whose items differ in length by nature.
		const stacked = (rs: Element[]) =>
			rs.every((c, i) => {
				const prev = i ? rs[i - 1].getBoundingClientRect() : null;
				return !prev || c.getBoundingClientRect().top >= prev.bottom - 1;
			});
		const bullets = children.some(
			(c) => styleOf(c).display === 'list-item' && styleOf(c).listStyleType !== 'none'
		);
		const runs: Element[][] = [];
		if (rowSel && stacked(children) && !bullets) runs.push(children);
		if (!rowSel) {
			// Runs of three or more look-alike children (a card's heading does not break its list).
			let run: Element[] = [];
			for (const c of [...children, null]) {
				if (c && rowish(c) && (!run.length || alike(run[0], c))) {
					run.push(c);
					continue;
				}
				if (run.length >= 3 && stacked(run)) runs.push(run);
				run = c && rowish(c) ? [c] : [];
			}
		}
		for (const found of runs) {
			// An expanded row, or one holding a list of its own, is a different kind of row.
			const kids = found.filter(
				(k) =>
					k.getAttribute('aria-hidden') !== 'true' &&
					k.textContent?.trim() &&
					!k.querySelector('[aria-expanded="true"], ul, ol, table, [role="list"]')
			);
			if (kids.length < 2) continue;
			lists.push({ parent: item(el), rows: kids.map(item) });
			for (const k of kids) rowEls.add(k);
		}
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
			const by = Math.max(byBottom, byTop);
			// Wholly inside this clipper (a box sized to its content): the next one out may cut.
			if (by <= 1) continue;
			// Wholly outside it, the element is not shown; a window about one item tall (a rolling
			// digit, a clamped line) crops by design.
			const partly = r.bottom > top && r.top < bottom && p.clientHeight >= 1.5 * r.height;
			if (partly && !cutSeen.some((c) => c.clipper === p && c.el.contains(el))) {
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
			if ((p.kind === 'card' && p.el === el) || !el.contains(p.el)) continue;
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
		// Empty: the stretches wider than a merge gap with no content, above, between and below.
		let gaps = 0;
		let at = inner.top;
		for (const b of bands) {
			if (b.top - at > o.gapMerge) gaps += b.top - at;
			at = Math.max(at, b.bottom);
		}
		if (inner.bottom - at > o.gapMerge) gaps += inner.bottom - at;
		// Content centred in the card (an empty state's line) is placed there on purpose.
		const above = bands.length ? bands[0].top - inner.top : 0;
		const below = inner.bottom - at;
		if (bands.length && above > o.gapMerge && Math.abs(above - below) <= 2) gaps = 0;
		cardSpace.push({
			item: item(el),
			empty: gaps / inner.height,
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
	// Text items: blocks of text, a run inside a paragraph (a bold number) counted with it.
	const screenBlocks = new Set<Element>();
	let coloured = 0;
	for (const el of everything) {
		const s = getComputedStyle(el);
		const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent?.trim());
		let block = el;
		while (own && styleOf(block).display === 'inline' && block.parentElement) {
			block = block.parentElement;
		}
		if (own) screenBlocks.add(block);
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
	// The page header is one no card holds (a card's own header is part of the card).
	const pageHeader = (h: Element) =>
		shown(h) && frameOf(h) === scope && !cards.has(h as HTMLElement);
	const headerEl =
		[...scope.querySelectorAll(o.header)].find(pageHeader) ??
		[...document.querySelectorAll(o.header)].find(pageHeader) ??
		null;
	let column: Element | null = o.content ? document.querySelector(o.content) : null;
	if (o.content && !column) {
		throw new Error(`layout-check: no element matches the content "${o.content}"`);
	}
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
		// One piece alone (an empty state's line) is no column: the scope is.
		const held = pieces.filter((p) => column?.contains(p.el) && !headerEl?.contains(p.el));
		if (held.length < 2) column = scope;
	}
	let content: Item | null = null;
	if (column) {
		// A card's edge is what shows; a plain column's is its content box.
		const shows = cards.has(column as HTMLElement);
		const r = shows ? column.getBoundingClientRect() : contentBox(column);
		content = { selector: selectorOf(column), box: box(r) };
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
		firstScreen: { texts: screenBlocks.size, colors: [...colors].sort(), coloured }
	};
}
