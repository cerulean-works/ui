import { describe, expect, it } from 'vitest';
import { stateTone } from './tone.js';

describe('stateTone', () => {
	it('maps each token word to itself', () => {
		for (const tone of ['running', 'finished', 'preempting', 'failed', 'idle'])
			expect(stateTone(tone)).toBe(tone);
	});

	it('maps the apps’ own words onto the five colours', () => {
		expect(stateTone('crashed')).toBe('failed');
		expect(stateTone('waits')).toBe('preempting');
		expect(stateTone('pending')).toBe('idle');
		expect(stateTone('completed')).toBe('finished');
		expect(stateTone('drained')).toBe('preempting');
	});

	it('reads Slurm states whatever their case, flags and dashes', () => {
		expect(stateTone('RUNNING')).toBe('running');
		expect(stateTone('CANCELLED by 1042')).toBe('idle');
		expect(stateTone('OUT_OF_MEMORY')).toBe('failed');
		expect(stateTone('node-fail')).toBe('failed');
	});

	it('falls back to idle for an unknown or empty word', () => {
		expect(stateTone('reticulating')).toBe('idle');
		expect(stateTone('')).toBe('idle');
		expect(stateTone('   ')).toBe('idle');
	});
});
