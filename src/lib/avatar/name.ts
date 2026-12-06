/**
 * The series colours white initials read on: the light ones (yellow, pink, light green, olive)
 * are left out.
 */
const COLORS = [1, 2, 6, 7, 8, 9, 10, 11].map((n) => `var(--series-${n})`);

/**
 * A stable colour for a name, one of the series tokens: the same person or tag gets the same
 * colour on every page and every visit. Case and outer spaces don't change it.
 */
export function nameColor(name: string): string {
	let hash = 7;
	for (const c of name.trim().toLowerCase()) hash = (hash * 31 + c.codePointAt(0)!) >>> 0;
	return COLORS[hash % COLORS.length];
}

/** Up to two initials: a person's first and last names', or a handle's first letter. */
export function initials(name: string): string {
	const words = name
		.trim()
		.split(/[\s._-]+/)
		.filter(Boolean);
	if (!words.length) return '?';
	const letters = words.length > 1 ? [words[0], words.at(-1)!] : [words[0]];
	return letters.map((w) => [...w][0].toUpperCase()).join('');
}
