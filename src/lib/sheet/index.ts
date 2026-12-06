import { Dialog as DialogPrimitive } from 'bits-ui';

// A sheet is a dialog drawn at an edge: everything but its Content is the dialog's.
export const Root = DialogPrimitive.Root;
export type RootProps = DialogPrimitive.RootProps;
export {
	Trigger,
	Close,
	Header,
	Footer,
	Title,
	Description,
	type TriggerProps,
	type CloseProps,
	type HeaderProps,
	type FooterProps
} from '../dialog/index.js';
export {
	default as Content,
	type SheetContentProps as ContentProps,
	type SheetSide as Side
} from './SheetContent.svelte';
