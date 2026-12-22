/**
 * Every tolerance of the layout check, in one place (`ui/docs/design.md` section 4, part 1).
 * Pixels are CSS pixels. A urls file may override `maxLeftEdges` per app or page (`edges`).
 */
export const TOLERANCES = {
	/** Edges within this many px of a cluster's first edge join that cluster. */
	edgeCluster: 1,
	/** An edge cluster this close to a busier one (but not in it) is a near miss. */
	nearMiss: 6,
	/** Left-edge clusters a page may declare: page inset, card inset, one indent, one spare. */
	maxLeftEdges: 4,
	/** Text counts as sitting on its frame's right edge when it ends within this of it. */
	rightReach: 48,
	/** Cards in one row may differ in top, bottom and height by this much. */
	sibling: 0.5,
	/** Cards whose tops are this close sit in one row, even when one is much shorter. */
	rowSnap: 12,
	/** Rows of one list may differ in height by this much (a last row without its rule). */
	listRow: 1,
	/** A box reaching past its clipping ancestor by more than this is cut. */
	cut: 1,
	/** Content and header boxes of an app's pages may differ by this much. */
	width: 0.5,
	/** A card fails when no content row fills more than this share of its content box's height. */
	maxEmpty: 1 / 3,
	/** Content rows closer than this count as one band when measuring a card's empty share. */
	gapMerge: 16,
	/** A painted box this large or larger is a card; smaller ones (buttons too) are chips. */
	cardMinWidth: 96,
	cardMinHeight: 48,
	/** A colour is grey below this HSL saturation; greys are not counted. */
	greySaturation: 0.15
};

export type Tolerances = typeof TOLERANCES;

/** The laptop and the wall, as in section 4 of `ui/docs/design.md`. */
export const VIEWPORTS = [
	{ width: 1280, height: 800 },
	{ width: 1920, height: 1080 }
];
