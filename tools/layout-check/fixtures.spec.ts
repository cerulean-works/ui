/**
 * Each fault the layout check exists for, as a small page: the bad page fails for that reason,
 * the fixed page passes every check. Runs headless Chromium in node, as the CLI does.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { chromium, type Browser } from 'playwright';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { checkCramming, checkPage, checkWidths, type CheckName, type Failure } from './checks.ts';
import { TOLERANCES } from './config.ts';
import { measurePage, type PageMeasure } from './measure.ts';

let browser: Browser;
beforeAll(async () => {
	browser = await chromium.launch();
});
afterAll(async () => {
	await browser.close();
});

async function measure(fixture: string): Promise<PageMeasure> {
	const page = await browser.newPage({ viewport: { width: 1280, height: 800 } });
	await page.setContent(readFileSync(new URL(`fixtures/${fixture}`, import.meta.url), 'utf8'));
	const m = await page.evaluate(measurePage, {
		scope: 'main',
		header: 'header',
		content: null,
		rightReach: TOLERANCES.rightReach,
		rowSnap: TOLERANCES.rowSnap,
		gapMerge: TOLERANCES.gapMerge,
		cardMinWidth: TOLERANCES.cardMinWidth,
		cardMinHeight: TOLERANCES.cardMinHeight,
		greySaturation: TOLERANCES.greySaturation
	});
	await page.close();
	return m;
}

const checks = (fs: Failure[]): CheckName[] => [...new Set(fs.map((f) => f.check))];
const pageChecks = async (fixture: string) =>
	checkPage(await measure(fixture), TOLERANCES, TOLERANCES.maxLeftEdges);

describe('a page check fails on its fault and passes the fix', () => {
	const cases: [string, CheckName][] = [
		['edges', 'shared-edges'],
		['siblings', 'equal-siblings'],
		['list', 'list-rows'],
		['cut', 'cut'],
		['dead', 'dead-space'],
		['button', 'shared-edges'],
		['hidden', 'cut'],
		['right', 'shared-edges'],
		['contents', 'equal-siblings'],
		['selected', 'list-rows'],
		['tallscroll', 'cut'],
		['navrow', 'equal-siblings'],
		['heightbox', 'cut']
	];
	for (const [fixture, check] of cases) {
		it(`${fixture}: ${check}`, async () => {
			expect(checks(await pageChecks(`${fixture}.bad.html`))).toEqual([check]);
			expect(await pageChecks(`${fixture}.good.html`)).toEqual([]);
		});
	}

	it('passes prose, inline runs, a stat tile, a form, a dot and a spanning card', async () => {
		expect(await pageChecks('clean.html')).toEqual([]);
	});

	// Well-laid-out pages the review found flagged: prose lists, form fields, nested surfaces,
	// a selected row, a card's own header, a split view, named grid areas, centred states.
	const clean = readdirSync(new URL('fixtures/clean', import.meta.url));
	for (const fixture of clean) {
		it(`passes clean/${fixture}`, async () => {
			expect(await pageChecks(`clean/${fixture}`)).toEqual([]);
		});
	}

	it('names the offending element and its numbers', async () => {
		const [cut] = await pageChecks('cut.bad.html');
		expect(cut.selector).toBe('li:nth-of-type(4)');
		expect(cut.numbers.by).toBe(12);
		const [row] = await pageChecks('siblings.bad.html');
		expect(row.numbers.heightSpread).toBe(40);
	});
});

describe('same width across pages', () => {
	it('fails the page whose column is narrower, and passes equal ones', async () => {
		const a = await measure('width-a.html');
		const page = (name: string, measure: PageMeasure) => ({ name, fullBleed: false, measure });
		const bad = checkWidths(
			[page('a', a), page('b', await measure('width-b.bad.html'))],
			TOLERANCES
		);
		expect(bad.get('a')).toEqual([]);
		expect(bad.get('b')?.[0].numbers).toMatchObject({
			part: 'content',
			width: 640,
			usualWidth: 960
		});
		const good = checkWidths(
			[page('a', a), page('b', await measure('width-b.good.html'))],
			TOLERANCES
		);
		expect([...good.values()].flat()).toEqual([]);
	});
});

describe('cramming against the original', () => {
	it('fails on more text items and colours, passes on fewer', async () => {
		const before = await measure('cram.before.html');
		const bad = checkCramming(await measure('cram.after.bad.html'), before);
		expect(bad.map((f) => f.numbers)).toEqual([
			{ texts: 6, before: 3 },
			{ colors: 3, before: 1 }
		]);
		expect(checkCramming(await measure('cram.after.good.html'), before)).toEqual([]);
	});
});
