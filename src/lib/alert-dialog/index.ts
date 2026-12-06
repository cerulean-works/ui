import { AlertDialog as AlertDialogPrimitive } from 'bits-ui';

export const Root = AlertDialogPrimitive.Root;
export type RootProps = AlertDialogPrimitive.RootProps;
// Its trigger, header, footer, title and description are the dialog's: bits-ui shares them.
export {
	Trigger,
	Header,
	Footer,
	Title,
	Description,
	type TriggerProps,
	type HeaderProps,
	type FooterProps
} from '../dialog/index.js';
export {
	default as Content,
	type AlertDialogContentProps as ContentProps
} from './AlertDialogContent.svelte';
export {
	default as Action,
	type AlertDialogActionProps as ActionProps
} from './AlertDialogAction.svelte';
export {
	default as Cancel,
	type AlertDialogCancelProps as CancelProps
} from './AlertDialogCancel.svelte';
