import { untrack } from 'svelte';

/** Made once: an axis asks for its days each time it draws. */
const DAY = new Intl.DateTimeFormat('en-US', { month: 'short', day: '2-digit' });

/** Every word the library says itself, in English. What a caller passes (labels) isn't here. */
export const WORDS = {
	actions: 'Actions',
	actionsFor: (name: string) => `Actions for ${name}`,
	allSame: 'All the same',
	appearance: 'Appearance',
	apply: 'Apply',
	auditLog: 'Recorded in the audit log',
	back: 'Back',
	breadcrumbs: 'Breadcrumbs',
	cancel: 'Cancel',
	changeFilter: (field: string, value: string) => `${field}: ${value}, change`,
	chartEmpty: 'no values',
	chartKeys:
		'Arrow keys read point by point, Shift and arrows pan, plus and minus zoom, 0 shows all.',
	chartLatest: (values: string) => `Latest: ${values}.`,
	chartRange: (series: number, from: string, to: string) => `${series} series, ${from} to ${to}.`,
	chartUnavailable: 'The lines could not be drawn: this browser has no WebGL 2.',
	choose: 'Choose',
	clearFilters: 'Clear filters',
	close: 'Close',
	closeRow: (row: string) => `Close ${row}`,
	closeSidebar: 'Close the sidebar',
	columns: 'Columns',
	commandPalette: 'Command palette',
	confirm: 'Confirm',
	copied: 'Copied',
	copy: 'Copy',
	/** Its text is always empty, as it may be a secret. It stays for the words apps wrote with it. */
	copyFailed: (() => "Couldn't copy. The browser blocked the clipboard.") as (
		text: string
	) => string,
	copyName: 'Copy name',
	/** The browser blocked the clipboard, but the text is on screen and now selected. */
	copySelected: "Couldn't copy. Copy the selection by hand.",
	create: 'Create',
	createNamed: (name: string) => `Create “${name}”`,
	current: 'Current',
	dark: 'Dark',
	details: 'Details',
	didNotAnswer: 'Didn’t answer',
	display: 'Display',
	done: 'Done',
	error: 'Error',
	filter: 'Filter',
	filterItems: 'Filter…',
	filterShortcuts: 'Filter shortcuts',
	filters: 'Filters',
	found: (n: number) => `${n} found`,
	general: 'General',
	goTo: 'Go to',
	hidePane: (pane: string) => `Hide ${pane.toLowerCase()}`,
	hideSidebar: 'Hide sidebar',
	is: 'is',
	keyboardShortcuts: 'Keyboard shortcuts',
	legend: 'Legend',
	levels: 'Levels',
	light: 'Light',
	listEscape: 'Let go of the row',
	listExtend: 'Select rows as you go',
	listNext: 'Next row',
	listOpen: 'Open the row',
	listPrevious: 'Previous row',
	listSearch: 'Search the list',
	listSelect: 'Select the row',
	lists: 'Lists',
	loadFailed: 'Couldn’t load this',
	loading: 'Loading',
	loadingPage: 'Loading the page',
	lookInside: 'Look inside',
	main: 'Main',
	more: (n: number) => `${n} more`,
	nextPage: 'Next page',
	noData: 'No data in this range',
	noMatches: 'No matches',
	noRows: 'No rows match these filters',
	noShortcut: 'No shortcut matches',
	note: 'Note',
	nothingHere: 'Nothing here matches',
	nothingMatches: 'Nothing matches',
	/** After a figure, its unit following: `213` `of 256` `GPUs`. */
	of: (total: string) => `of ${total}`,
	/** After a pager's rows: `1–50` `of 1,200`. */
	ofRows: (total: string) => `of ${total}`,
	open: 'Open',
	openNewTab: 'Open in a new tab',
	openRow: (row: string) => `Open ${row}`,
	outOf: (value: string, max: string) => `${value} of ${max}`,
	pages: (label: string) => `${label} pages`,
	perPage: (what: string | number) => `${what} per page`,
	previousPage: 'Previous page',
	properties: 'Properties',
	ready: 'Ready',
	reason: 'Reason',
	reasonMissing: 'Say why: the reason is recorded.',
	recent: 'Recent',
	remove: 'Remove',
	removeFilter: (field: string) => `Remove the ${field} filter`,
	removeNamed: (name: string) => `Remove ${name}`,
	resetWidths: 'Reset widths',
	resize: (name: string) => `Resize ${name}`,
	resizeHint: 'Drag to resize, double-click to reset',
	run: 'Run',
	saved: 'Saved',
	saving: 'Saving',
	search: 'Search',
	searchAndRun: 'Search and run commands',
	searchFailed: 'Search failed',
	searchIn: (level: string) => `Search ${level}`,
	searchList: 'Search…',
	searchOrJump: 'Search or jump to',
	searching: 'Searching…',
	selectAllRows: 'Select all rows',
	selectRow: (row: string) => `Select ${row}`,
	settings: 'Settings',
	showAll: (n: string) => `Show all ${n}`,
	showPane: (pane: string) => `Show ${pane.toLowerCase()}`,
	showSidebar: 'Show sidebar',
	sidebarWidth: 'Sidebar width',
	somethingWrong: 'Something went wrong. Try again.',
	step: (n: string) => `Step ${n}`,
	system: 'System',
	then: 'then',
	tick: 'Tick',
	toggleSidebar: 'Hide or show the sidebar',
	tooNarrow: 'Too narrow',
	topHit: 'Top hit',
	/** Around the name to type before a dangerous change: `Type <name> to confirm`. */
	typeToConfirm: ['Type', 'to confirm'] as [before: string, after: string],
	untick: 'Untick',
	use: (op: string) => `Use ${op}`,
	useDark: 'Use the dark theme',
	useLight: 'Use the light theme',
	useSystem: 'Use the system theme',
	views: 'Views',
	warning: 'Warning',
	/** A day on a time axis: `Dec 07`. */
	day: (date: Date) => DAY.format(date)
};

/** The library's words in one language. */
export type Words = typeof WORDS;

let source = () => WORDS;

/**
 * Says the library's words in the app's language: English until this is called. Call it before the
 * first draw; a page keeps its language, so changing it reloads the page. The source is asked for
 * each word, so a server can answer each request in its reader's language.
 *
 *   setWords(() => (locale() === 'zh-TW' ? zhTW : WORDS));
 */
export function setWords(from: () => Words) {
	source = from;
}

/** The words in use. Read them where they are drawn, never as a module loads. */
export const words = () => untrack(source);
