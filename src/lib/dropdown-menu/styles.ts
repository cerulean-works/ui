/**
 * The floating surface menus and the select list share. It opens and closes in one frame, as
 * Linear's menus do: a menu is a tool reached for many times a minute, and any motion on it is
 * felt as waiting.
 */
export const menuSurface = [
	'z-50 overflow-x-hidden overflow-y-auto rounded-lg bg-popover p-1 text-popover-foreground',
	'shadow-popover outline-none'
];

/**
 * While a submenu is open its parent's other items dim, so the eye follows the open branch.
 * Submenus are portalled, so only the parent's own items match.
 */
export const dimBesideOpenSubmenu = [
	'[&_[role^=menuitem]]:transition-opacity',
	'[&:has([data-slot=dropdown-menu-sub-trigger][data-state=open])_[role^=menuitem]:not([data-state=open])]:opacity-60'
];

/**
 * A 32px row, highlighted while hovered or reached with the arrow keys. The highlight is a wash
 * of the ink, so it shows on the popover surface in both modes (`muted` barely does in dark).
 */
export const menuItem = [
	'relative flex h-8 w-full cursor-default items-center gap-2 rounded-sm px-2 text-body',
	'text-foreground outline-none select-none data-highlighted:bg-foreground/7',
	'data-disabled:pointer-events-none data-disabled:opacity-50 data-inset:pl-7.5'
];

/** The heading over a group of rows. */
export const menuHeading = 'px-2 pt-1.5 pb-1 text-small font-medium text-muted-foreground';
