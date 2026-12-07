/**
 * Screenshots of gallery pages in light and dark: `node scripts/shoot.mjs <outDir> [route...]`.
 * Expects the gallery at GALLERY_URL (default http://localhost:5173, `pnpm dev`). With no routes
 * it shoots every page in the sidebar.
 */
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright';

const base = process.env.GALLERY_URL ?? 'http://localhost:5173';
const [outDir = 'shots', ...asked] = process.argv.slice(2);
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({
	viewport: { width: 1440, height: 1000 },
	deviceScaleFactor: 2
});
await page.goto(base);
const routes = asked.length
	? asked
	: [
			'/',
			...(await page.$$eval('nav a[href^="/"]', (as) => as.map((a) => a.getAttribute('href'))))
		];

for (const route of [...new Set(routes)]) {
	for (const mode of ['light', 'dark']) {
		await page.goto(base + route, { waitUntil: 'networkidle' });
		await page.evaluate((m) => {
			localStorage.setItem('cui-mode', m);
			document.documentElement.classList.toggle('dark', m === 'dark');
		}, mode);
		// Charts measure themselves a frame or two after hydrating.
		await page.waitForTimeout(600);
		const name = route === '/' ? 'tokens' : route.slice(1).replaceAll('/', '-');
		await page.locator('main').screenshot({ path: `${outDir}/${name}-${mode}.png` });
	}
}
await browser.close();
