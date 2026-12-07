import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { EASE, EASE_DATA, MOTION } from './motion.js';

const tokens = readFileSync(new URL('../styles/tokens.css', import.meta.url), 'utf8');

describe('MOTION', () => {
	it('matches every motion duration in tokens.css', () => {
		const declared = Object.fromEntries(
			[...tokens.matchAll(/--motion-(\w+):\s*(\d+)ms;/g)].map((m) => [m[1], Number(m[2])])
		);
		expect(declared).toEqual(MOTION);
	});

	it('matches the two easing curves in tokens.css', () => {
		expect(tokens).toContain(`--motion-ease: ${EASE};`);
		expect(tokens).toContain(`--motion-ease-data: ${EASE_DATA};`);
	});
});
