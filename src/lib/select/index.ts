import { Select as SelectPrimitive } from 'bits-ui';

export const Root = SelectPrimitive.Root;
export const Group = SelectPrimitive.Group;
export type RootProps = SelectPrimitive.RootProps;

export {
	default as Trigger,
	type SelectTriggerProps as TriggerProps
} from './SelectTrigger.svelte';
export {
	default as Content,
	type SelectContentProps as ContentProps
} from './SelectContent.svelte';
export { default as Item, type SelectItemProps as ItemProps } from './SelectItem.svelte';
export { default as GroupHeading } from './SelectGroupHeading.svelte';
export { default as Separator } from './SelectSeparator.svelte';
