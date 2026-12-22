import { toast as sonner } from 'svelte-sonner';
import { undo } from './undo.js';

export { default as Toaster, type ToasterProps } from './Toaster.svelte';
export { UNDO_MS, type UndoOptions } from './undo.js';

/**
 * Shows a toast: svelte-sonner's `toast` (`toast.success`, `toast.error`, ...) and `toast.undo`
 * for a done action with a way back.
 */
export const toast: typeof sonner & { undo: typeof undo } = Object.assign(
	((...args: Parameters<typeof sonner>) => sonner(...args)) as typeof sonner,
	sonner,
	{ undo }
);
