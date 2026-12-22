/**
 * The detail pane's state, shared by every page that has one: hidden on one, it stays hidden on
 * the next, as Linear's does. Kept for the session.
 */
export const detailPane = $state({ open: true });
