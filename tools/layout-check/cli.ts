/**
 * The measured part of the visual check (`ui/docs/design.md` section 4, part 1):
 *
 *   pnpm layout-check --urls <file> [--before <urls file>] --out <dir>
 *
 * Opens each page of the urls file in headless Chromium at 1280x800 and 1920x1080, measures it
 * from the DOM, and writes `<dir>/report.json`, `<dir>/report.md` and cropped shots with the
 * offending boxes outlined. `--before` names the original app's pages (paired by `name`) for the
 * cramming check. Exits 1 when any check fails. The urls file is JSON:
 *
 *   { "app": "canopy", "commit": "b894cd6", "base": "http://localhost:5346",
 *     "scope": "main", "header": "header", "edges": 4, "theme": "light",
 *     "pages": [{ "name": "burn", "url": "/burn", "wait": 800 },
 *               { "name": "wall", "url": "/", "fullBleed": true, "scope": "body" }] }
 *
 * Per page: `fullBleed` (left out of the width comparison), `edges` (declared left edges),
 * `scope`, `header`, `content` (selectors), `wait` (ms after load), `waitFor` (a selector),
 * `run` (a script run in the page before the wait, to bring a state on screen).
 * App-wide: `storageState` (a Playwright storage state file, for signed-in pages).
 */
import { mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { chromium, type Browser, type Page } from 'playwright';
import { checkCramming, checkPage, checkWidths } from './checks.ts';
import { TOLERANCES, VIEWPORTS } from './config.ts';
import { measurePage, type Box, type PageMeasure } from './measure.ts';
import { writeReport, type PageResult } from './report.ts';

type PageSpec = {
	name: string;
	url: string;
	fullBleed?: boolean;
	edges?: number;
	scope?: string;
	header?: string;
	content?: string;
	wait?: number;
	waitFor?: string;
	run?: string;
};

type UrlsFile = {
	app: string;
	commit?: string;
	base?: string;
	theme?: 'light' | 'dark';
	scope?: string;
	header?: string;
	content?: string;
	edges?: number;
	storageState?: string;
	pages: PageSpec[];
};

const { values: args } = parseArgs({
	options: { urls: { type: 'string' }, before: { type: 'string' }, out: { type: 'string' } }
});
if (!args.urls || !args.out) {
	console.error('usage: pnpm layout-check --urls <file> [--before <urls file>] --out <dir>');
	process.exit(2);
}
const read = (file: string): UrlsFile => JSON.parse(readFileSync(file, 'utf8'));
const app = read(args.urls);
const original = args.before ? read(args.before) : null;
const out = resolve(args.out);
// Shots and reports of an earlier run in the same folder would read as this run's.
for (const old of ['shots', 'report.md', 'report.json']) {
	rmSync(join(out, old), { recursive: true, force: true });
}
mkdirSync(join(out, 'shots'), { recursive: true });

async function open(browser: Browser, file: UrlsFile, spec: PageSpec, vp: (typeof VIEWPORTS)[0]) {
	const context = await browser.newContext({
		viewport: vp,
		colorScheme: file.theme ?? 'light',
		storageState: file.storageState
	});
	const page = await context.newPage();
	const url = new URL(spec.url, file.base).href;
	const response = await page.goto(url);
	// An error page in the app's shell would measure as a near-empty page and pass.
	if (response && !response.ok()) {
		throw new Error(`${spec.name}: ${url} answered ${response.status()}`);
	}
	// A page that polls never goes quiet: give it a few seconds, then measure anyway.
	await page.waitForLoadState('networkidle', { timeout: 5000 }).catch(() => {});
	if (spec.waitFor) await page.locator(spec.waitFor).first().waitFor();
	// The first screen is the top of the page, whatever scroll the browser restored.
	await page.evaluate(() => scrollTo(0, 0));
	if (spec.run) await page.evaluate(spec.run);
	// Charts and fitted text measure themselves a frame or two after hydrating.
	await page.waitForTimeout(spec.wait ?? 800);
	const measure: PageMeasure = await page.evaluate(measurePage, {
		scope: spec.scope ?? file.scope ?? 'main',
		header: spec.header ?? file.header ?? 'header',
		content: spec.content ?? file.content ?? null,
		rightReach: TOLERANCES.rightReach,
		rowSnap: TOLERANCES.rowSnap,
		gapMerge: TOLERANCES.gapMerge,
		cardMinWidth: TOLERANCES.cardMinWidth,
		cardMinHeight: TOLERANCES.cardMinHeight,
		greySaturation: TOLERANCES.greySaturation
	});
	return { page, measure };
}

/**
 * A shot with each of `boxes` outlined in red: the first screen, or (with `anchor`) the part of
 * the page around the boxes after scrolling the anchor's element into view. Boxes were measured
 * with the page as it was measured, so the scroll since then is the shift to the viewport; each
 * shot puts the scroll back afterwards.
 */
async function shoot(page: Page, boxes: Box[], file: string, anchor: string | null) {
	const clip = await page.evaluate(
		({ boxes, anchor }) => {
			const el = anchor ? document.querySelector(anchor) : null;
			// The window's own scroll is scrollX and scrollY, not the root's scrollTop again.
			const chain: HTMLElement[] = [];
			for (let p = el?.parentElement; p && p !== document.documentElement; p = p.parentElement) {
				chain.push(p);
			}
			const saved = { x: scrollX, y: scrollY, at: chain.map((p) => [p.scrollLeft, p.scrollTop]) };
			(window as unknown as { layoutCheckScroll: typeof saved }).layoutCheckScroll = saved;
			el?.scrollIntoView({ block: 'center', inline: 'nearest' });
			let dx = scrollX - saved.x;
			let dy = scrollY - saved.y;
			chain.forEach((p, i) => {
				dx += p.scrollLeft - saved.at[i][0];
				dy += p.scrollTop - saved.at[i][1];
			});
			const layer = document.createElement('div');
			layer.id = 'layout-check-marks';
			for (const b of boxes) {
				const mark = document.createElement('div');
				mark.style.cssText =
					`position:fixed;left:${b.x - dx}px;top:${b.y - dy}px;width:${b.w}px;` +
					`height:${b.h}px;outline:2px solid #e5484d;outline-offset:-1px;` +
					'pointer-events:none;z-index:2147483647';
				layer.append(mark);
			}
			document.body.append(layer);
			if (!anchor) return null;
			const pad = 24;
			const x = Math.max(0, Math.min(...boxes.map((b) => b.x - dx)) - pad);
			const y = Math.max(0, Math.min(...boxes.map((b) => b.y - dy)) - pad);
			const right = Math.min(innerWidth, Math.max(...boxes.map((b) => b.x + b.w - dx)) + pad);
			const bottom = Math.min(innerHeight, Math.max(...boxes.map((b) => b.y + b.h - dy)) + pad);
			return right > x && bottom > y ? { x, y, width: right - x, height: bottom - y } : null;
		},
		{ boxes, anchor }
	);
	await page.screenshot({ path: join(out, file), ...(clip ? { clip } : {}) });
	await page.evaluate((anchor) => {
		document.getElementById('layout-check-marks')?.remove();
		const el = anchor ? document.querySelector(anchor) : null;
		const chain: HTMLElement[] = [];
		for (let p = el?.parentElement; p && p !== document.documentElement; p = p.parentElement) {
			chain.push(p);
		}
		type Saved = { x: number; y: number; at: number[][] };
		const saved = (window as unknown as { layoutCheckScroll: Saved }).layoutCheckScroll;
		chain.forEach((p, i) => p.scrollTo(saved.at[i][0], saved.at[i][1]));
		scrollTo(saved.x, saved.y);
	}, anchor);
}

const MAX_SHOTS = 25;
const browser = await chromium.launch();
const results: PageResult[] = [];
for (const vp of VIEWPORTS) {
	const viewport = `${vp.width}x${vp.height}`;
	const views: { result: PageResult; page: Page; spec: PageSpec }[] = [];
	for (const spec of app.pages) {
		const { page, measure } = await open(browser, app, spec, vp);
		const twin = original?.pages.find((p) => p.name === spec.name);
		// A new route has no original: its other checks still run, cramming says it was skipped.
		if (original && !twin) console.error(`${spec.name}: no original page, cramming not checked`);
		let before: PageMeasure | null = null;
		if (original && twin) {
			const opened = await open(browser, original, twin, vp);
			before = opened.measure;
			await opened.page.context().close();
		}
		const failures = [
			...checkPage(measure, TOLERANCES, spec.edges ?? app.edges ?? TOLERANCES.maxLeftEdges),
			...(before ? checkCramming(measure, before) : [])
		].map((f) => ({ ...f, shot: null as string | null }));
		const stem = `shots/${spec.name}-${viewport}`;
		const overview = `${stem}.png`;
		const marks = [measure.content, measure.header].flatMap((i) => (i ? [i.box] : []));
		await shoot(page, marks, overview, null);
		for (const [i, f] of failures.slice(0, MAX_SHOTS).entries()) {
			if (!f.boxes.length) continue;
			f.shot = `${stem}-${i + 1}-${f.check}.png`;
			await shoot(page, f.boxes, f.shot, f.selector);
		}
		const result = {
			name: spec.name,
			url: measure.url,
			viewport,
			measure,
			before,
			failures,
			overview
		};
		views.push({ result, page, spec });
	}
	const widths = checkWidths(
		views.map((v) => ({
			name: v.spec.name,
			fullBleed: v.spec.fullBleed ?? false,
			measure: v.result.measure
		})),
		TOLERANCES
	);
	for (const { result, page } of views) {
		const shot = result.overview;
		result.failures.push(...(widths.get(result.name) ?? []).map((f) => ({ ...f, shot })));
		await page.context().close();
		results.push(result);
	}
}
await browser.close();

const failed = writeReport(out, {
	app: app.app,
	commit: app.commit ?? null,
	before: original ? { app: original.app, commit: original.commit ?? null } : null,
	tolerances: TOLERANCES,
	pages: results
});
console.log(`${failed ? `${failed} failures` : 'pass'}: ${join(out, 'report.md')}`);
process.exit(failed ? 1 : 0);
