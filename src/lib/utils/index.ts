import { clsx, type ClassValue } from 'clsx';
import { extendTailwindMerge } from 'tailwind-merge';
import { createTV } from 'tailwind-variants';

/**
 * tailwind-merge, told about Cerulean's scales: without it `text-body` reads as a colour and
 * knocks out `text-primary-foreground`.
 */
const twMergeConfig = {
	extend: {
		theme: {
			text: ['micro', 'small', 'body', 'large', 'title', 'display'],
			shadow: ['popover', 'glow']
		}
	}
};

const twMerge = extendTailwindMerge(twMergeConfig);

/** Class names joined, with later Tailwind classes winning over earlier ones they conflict with. */
export function cn(...inputs: ClassValue[]): string {
	return twMerge(clsx(inputs));
}

/** `tailwind-variants`' `tv`, merging with the same scales as `cn`. */
export const tv = createTV({ twMergeConfig });

export type { ClassValue };

// Prop helpers for wrapping bits-ui parts, as shadcn-svelte names them.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChild<T> = T extends { child?: any } ? Omit<T, 'child'> : T;
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export type WithoutChildren<T> = T extends { children?: any } ? Omit<T, 'children'> : T;
export type WithoutChildrenOrChild<T> = WithoutChildren<WithoutChild<T>>;
/** Props plus a bindable `ref` to the rendered element. */
export type WithElementRef<T, U extends HTMLElement = HTMLElement> = T & { ref?: U | null };
