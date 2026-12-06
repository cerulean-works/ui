import { Popover as PopoverPrimitive } from 'bits-ui';

export const Root = PopoverPrimitive.Root;
export const Close = PopoverPrimitive.Close;
export type RootProps = PopoverPrimitive.RootProps;
export {
	default as Trigger,
	type PopoverTriggerProps as TriggerProps
} from './PopoverTrigger.svelte';
export {
	default as Content,
	type PopoverContentProps as ContentProps
} from './PopoverContent.svelte';
