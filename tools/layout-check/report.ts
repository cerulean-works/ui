/**
 * The layout check's output: `report.json` with every number, and `report.md` with failures
 * first (selector, numbers, cropped shot), then each page's measured edges and boxes.
 */
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Tolerances } from './config.ts';
import { edgeGroups, type Failure } from './checks.ts';
import type { PageMeasure } from './measure.ts';

export type PageResult = {
	name: string;
	url: string;
	viewport: string;
	measure: PageMeasure;
	before: PageMeasure | null;
	failures: (Failure & { shot: string | null })[];
	overview: string;
};

export type Run = {
	app: string;
	commit: string | null;
	before: { app: string; commit: string | null } | null;
	tolerances: Tolerances;
	pages: PageResult[];
};

const fmt = (b: { x: number; y: number; w: number; h: number }) =>
	`x ${b.x.toFixed(1)}, y ${b.y.toFixed(1)}, ${b.w.toFixed(1)} x ${b.h.toFixed(1)}`;

export function writeReport(out: string, run: Run): number {
	writeFileSync(join(out, 'report.json'), JSON.stringify(run, null, '\t'));
	const failed = run.pages.flatMap((p) => p.failures.map((f) => ({ page: p, f })));
	const lines = [
		`# Layout check: ${run.app}${run.commit ? ` at ${run.commit}` : ''}`,
		'',
		run.before
			? `Original: ${run.before.app}${run.before.commit ? ` at ${run.before.commit}` : ''}.`
			: 'No original given: cramming not checked.',
		'',
		`**${failed.length ? `${failed.length} failures` : 'Pass'}** over ${run.pages.length} ` +
			'page views. Tolerances in `tools/layout-check/config.ts`.',
		'',
		'## Failures',
		''
	];
	if (!failed.length) lines.push('None.', '');
	for (const { page, f } of failed) {
		lines.push(`### ${page.name} at ${page.viewport}: ${f.check}`, '');
		lines.push(`- ${f.message}`, `- \`${f.selector}\``);
		lines.push(
			`- ${Object.entries(f.numbers)
				.map(([k, v]) => `${k} ${v}`)
				.join(', ')}`
		);
		if (f.shot) lines.push('', `![${f.check}](${f.shot})`);
		lines.push('');
	}
	lines.push('## Measured', '');
	for (const p of run.pages) {
		const m = p.measure;
		lines.push(`### ${p.name} at ${p.viewport}`, '', `- URL: ${p.url}`, `- Shot: ${p.overview}`);
		lines.push(
			`- Content box: ${m.content ? `${fmt(m.content.box)} (\`${m.content.selector}\`)` : 'none'}`
		);
		lines.push(
			`- Header box: ${m.header ? `${fmt(m.header.box)} (\`${m.header.selector}\`)` : 'none'}`
		);
		for (const g of edgeGroups(m.edges, run.tolerances)) {
			const list = g.clusters.map((c) => `${c.at} (${c.members.length})`).join(', ');
			lines.push(`- ${g.side} edges, ${g.frame} frame: ${list || 'none'}`);
		}
		const emptiest = Math.round(Math.max(0, ...m.cards.map((c) => c.empty)) * 100);
		lines.push(
			`- Card rows ${m.rows.length}, lists ${m.lists.length}, cuts ${m.cuts.length}, cards ` +
				`${m.cards.length} (most empty ${emptiest}%)`
		);
		const f = m.firstScreen;
		const b = p.before?.firstScreen;
		lines.push(
			`- First screen: ${f.texts} text items, ${f.colors.length} colours on ${f.coloured} ` +
				`elements${b ? ` (original: ${b.texts}, ${b.colors.length} on ${b.coloured})` : ''}` +
				(run.before && !b ? ' (no original page: cramming not checked)' : ''),
			''
		);
	}
	writeFileSync(join(out, 'report.md'), lines.join('\n'));
	return failed.length;
}
