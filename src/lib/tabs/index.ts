import { Tabs as TabsPrimitive } from 'bits-ui';

export const Root = TabsPrimitive.Root;
export const Content = TabsPrimitive.Content;
export type RootProps = TabsPrimitive.RootProps;
export type ContentProps = TabsPrimitive.ContentProps;

export {
	default as List,
	type TabsListProps as ListProps,
	type TabsVariant as Variant
} from './TabsList.svelte';
export {
	default as Trigger,
	tabsTriggerClass,
	type TabsTriggerProps as TriggerProps
} from './TabsTrigger.svelte';
