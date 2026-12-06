import { describe, expect, it } from 'vitest';
import { cn } from './index.js';

describe('cn', () => {
	it('keeps a colour beside a scale size', () => {
		expect(cn('text-primary-foreground', 'text-body')).toBe('text-primary-foreground text-body');
	});

	it('lets a later size replace an earlier one', () => {
		expect(cn('text-small', 'text-body')).toBe('text-body');
	});

	it('lets a later colour replace an earlier one', () => {
		expect(cn('text-subtle', 'text-foreground')).toBe('text-foreground');
	});
});
