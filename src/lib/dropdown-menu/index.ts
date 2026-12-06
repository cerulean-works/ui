import { DropdownMenu as DropdownMenuPrimitive } from 'bits-ui';

export const Root = DropdownMenuPrimitive.Root;
export const Sub = DropdownMenuPrimitive.Sub;
export const Group = DropdownMenuPrimitive.Group;
export const RadioGroup = DropdownMenuPrimitive.RadioGroup;
export const CheckboxGroup = DropdownMenuPrimitive.CheckboxGroup;
export type RootProps = DropdownMenuPrimitive.RootProps;

export {
	default as Trigger,
	type DropdownMenuTriggerProps as TriggerProps
} from './DropdownMenuTrigger.svelte';
export {
	default as Content,
	type DropdownMenuContentProps as ContentProps
} from './DropdownMenuContent.svelte';
export {
	default as Item,
	type DropdownMenuItemProps as ItemProps
} from './DropdownMenuItem.svelte';
export {
	default as CheckboxItem,
	type DropdownMenuCheckboxItemProps as CheckboxItemProps
} from './DropdownMenuCheckboxItem.svelte';
export {
	default as RadioItem,
	type DropdownMenuRadioItemProps as RadioItemProps
} from './DropdownMenuRadioItem.svelte';
export {
	default as GroupHeading,
	type DropdownMenuGroupHeadingProps as GroupHeadingProps
} from './DropdownMenuGroupHeading.svelte';
export { default as Separator } from './DropdownMenuSeparator.svelte';
export {
	default as SubTrigger,
	type DropdownMenuSubTriggerProps as SubTriggerProps
} from './DropdownMenuSubTrigger.svelte';
export {
	default as SubContent,
	type DropdownMenuSubContentProps as SubContentProps
} from './DropdownMenuSubContent.svelte';
