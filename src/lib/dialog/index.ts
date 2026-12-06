import { Dialog as DialogPrimitive } from 'bits-ui';

export const Root = DialogPrimitive.Root;
export {
	default as Trigger,
	type DialogTriggerProps as TriggerProps
} from './DialogTrigger.svelte';
export { default as Close, type DialogCloseProps as CloseProps } from './DialogClose.svelte';
export {
	default as Content,
	type DialogContentProps as ContentProps
} from './DialogContent.svelte';
export { default as Header, type DialogHeaderProps as HeaderProps } from './DialogHeader.svelte';
export { default as Footer, type DialogFooterProps as FooterProps } from './DialogFooter.svelte';
export { default as Title } from './DialogTitle.svelte';
export { default as Description } from './DialogDescription.svelte';
export type RootProps = DialogPrimitive.RootProps;
