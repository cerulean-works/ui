/**
 * Numbers, amounts, sizes, durations and times as every Cerulean app writes them. One locale for
 * the package, whatever the browser's, so a figure reads the same in Taipei and in Berlin and a
 * page rendered on the server matches the one hydrated. Each formatter is built once.
 *
 *   num(1204880)          // '1,204,880'
 *   compact(12_900)       // '12.9K'
 *   money(412.5)          // '$412.50'
 *   bytes(4_200_000)      // '4.2 MB'
 *   duration(12_000)      // '3h 20m'
 *   percent(0.004)        // '<1%'
 *   date(run.started)     // 'Dec 22, 2026'
 *   ago(run.started)      // '3h ago'
 *
 * Nothing to show (null, undefined, NaN) reads `MISSING`.
 */

/** The package's one locale. */
export const LOCALE = 'en-US';

/** What a value that isn't there reads as. */
export const MISSING = '–';

const formats = {
	num: new Intl.NumberFormat(LOCALE, { maximumFractionDigits: 2 }),
	small: new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 3 }),
	plain: new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 4 }),
	compact: new Intl.NumberFormat(LOCALE, { notation: 'compact', maximumSignificantDigits: 3 }),
	date: new Intl.DateTimeFormat(LOCALE, { month: 'short', day: 'numeric', year: 'numeric' }),
	dateTime: new Intl.DateTimeFormat(LOCALE, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23'
	}),
	dateUtc: new Intl.DateTimeFormat(LOCALE, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		timeZone: 'UTC'
	}),
	dateTimeUtc: new Intl.DateTimeFormat(LOCALE, {
		month: 'short',
		day: 'numeric',
		year: 'numeric',
		hour: '2-digit',
		minute: '2-digit',
		hourCycle: 'h23',
		timeZone: 'UTC'
	}),
	dayInYear: new Intl.DateTimeFormat(LOCALE, { month: 'short', day: 'numeric' })
};

/** Currency formatters by code and precision, built on first use. */
const moneyFormats = new Map<string, Intl.NumberFormat>();

/** A time a formatter takes: a `Date`, milliseconds since the epoch, or an ISO 8601 string. */
export type TimeValue = Date | number | string;

const there = (n: number | null | undefined): n is number => n != null && Number.isFinite(n);

/**
 * A count or measure, grouped, at most two decimals: `1,204,880`, `3.14`. Under 1, three
 * significant figures, so a small value never reads as 0: `0.0042`, `0.0123`.
 */
export function num(n: number | null | undefined): string {
	if (!there(n)) return MISSING;
	return n !== 0 && Math.abs(n) < 1 ? formats.small.format(n) : formats.num.format(n);
}

/** Short for a tight place: as `num` under 1,000, then `12.9K`, `4.2M`, `1.3B`. */
export function compact(n: number | null | undefined): string {
	if (!there(n)) return MISSING;
	return Math.abs(n) < 1000 ? num(n) : formats.compact.format(n);
}

/** An amount as a meter writes it: four figures at most, compact from 10,000 (`12.3K`). */
export function amount(n: number): string {
	return Math.abs(n) >= 10_000 ? formats.compact.format(n) : formats.plain.format(n);
}

/**
 * Money in a currency (an ISO 4217 code, default `USD`): its minor unit under 100 (`$41.20`,
 * `¥41`), whole
 * above (`$412`), compact from a million (`$1.2M`). `NTD` is read as `TWD`. `cents` holds one
 * precision for figures shown together (a card's rows): `false` whole, `true` the minor unit.
 */
export function money(
	n: number | null | undefined,
	currency = 'USD',
	options: { cents?: boolean } = {}
): string {
	if (!there(n)) return MISSING;
	const asked = (currency || 'USD').toUpperCase();
	const code = asked === 'NTD' ? 'TWD' : asked;
	const size = Math.abs(n);
	const cents = options.cents ?? size < 100;
	const style = size >= 1_000_000 ? 'compact' : cents ? 'cents' : 'whole';
	const key = `${code}:${style}`;
	let format = moneyFormats.get(key);
	if (!format) {
		// A code from data that is no currency (`US$`) writes the amount and the code as given.
		if (!/^[A-Z]{3}$/.test(code)) return `${num(n)} ${currency}`;
		format = new Intl.NumberFormat(LOCALE, {
			style: 'currency',
			currency: code,
			...(style === 'compact'
				? { notation: 'compact', maximumSignificantDigits: 3 }
				: style === 'cents'
					? {}
					: { minimumFractionDigits: 0, maximumFractionDigits: 0 })
		});
		moneyFormats.set(key, format);
	}
	return format.format(n);
}

const BYTE_UNITS = ['B', 'KB', 'MB', 'GB', 'TB', 'PB'];

/** A size in decimal units, as disks and quotas count them: `812 B`, `4.2 MB`, `1.3 TB`. */
export function bytes(n: number | null | undefined): string {
	if (!there(n)) return MISSING;
	let size = Math.abs(n);
	let unit = 0;
	// From 999.5 a unit up: `1.0 MB`, never `1000 KB`.
	while (size >= 999.5 && unit < BYTE_UNITS.length - 1) {
		size /= 1000;
		unit++;
	}
	const shown = unit > 0 && size < 9.95 ? size.toFixed(1) : String(Math.round(size));
	return `${n < 0 ? '-' : ''}${shown} ${BYTE_UNITS[unit]}`;
}

/** A length of time in seconds, its two largest units: `42s`, `18m`, `3h 20m`, `2d 4h`. */
export function duration(seconds: number | null | undefined): string {
	if (!there(seconds) || seconds < 0) return MISSING;
	const s = Math.round(seconds);
	if (s < 60) return `${s}s`;
	// Seconds still count under ten minutes; a whole 60m is an hour.
	if (s < 600) return s % 60 ? `${Math.floor(s / 60)}m ${s % 60}s` : `${s / 60}m`;
	if (s < 3570) return `${Math.round(s / 60)}m`;
	if (s < 3600) return '1h';
	if (s < 86_400) {
		const h = Math.floor(s / 3600);
		const m = Math.round((s % 3600) / 60);
		if (m === 60) return h === 23 ? '1d' : `${h + 1}h`;
		return m ? `${h}h ${m}m` : `${h}h`;
	}
	const d = Math.floor(s / 86_400);
	const h = Math.round((s % 86_400) / 3600);
	return h === 24 ? `${d + 1}d` : h ? `${d}d ${h}h` : `${d}d`;
}

/** A share as a whole percentage; a sliver above 0 reads `<1%`, one short of all `>99%`. */
export function percent(fraction: number | null | undefined): string {
	if (!there(fraction)) return MISSING;
	if (fraction > 0 && fraction < 0.01) return '<1%';
	if (fraction > 0.99 && fraction < 1) return '>99%';
	return `${Math.round(fraction * 100)}%`;
}

/** Milliseconds since the epoch of a time; NaN when it can't be read. */
export function timeOf(value: TimeValue | null | undefined): number {
	if (value == null) return NaN;
	const ms =
		value instanceof Date ? value.getTime() : typeof value === 'number' ? value : Date.parse(value);
	// Past ±8.64e15 ms no Date can hold it: unreadable, like any other.
	return Math.abs(ms) <= 8.64e15 ? ms : NaN;
}

/** What `date` is told. */
export interface DateOptions {
	/** With the hour and minute: `Dec 22, 2026, 14:05`. */
	time?: boolean;
	/** In UTC, not the browser's zone. */
	utc?: boolean;
}

/** A day (`Dec 22, 2026`), with its time when asked (`Dec 22, 2026, 14:05`), local or UTC. */
export function date(value: TimeValue | null | undefined, options: DateOptions = {}): string {
	const ms = timeOf(value);
	if (!Number.isFinite(ms)) return MISSING;
	if (options.utc) return (options.time ? formats.dateTimeUtc : formats.dateUtc).format(ms);
	return (options.time ? formats.dateTime : formats.date).format(ms);
}

const MINUTE = 60;
const HOUR = 3600;
const DAY = 86_400;

/**
 * How long ago a time was, or how far ahead: `just now` (under a minute), `12m ago`, `3h ago`,
 * `2d ago`, `3w ago`, `in 12m`. From 30 days it is the day (`Nov 2`, with the year when not
 * this one's). `now` in milliseconds, default the clock.
 */
export function ago(value: TimeValue | null | undefined, now = Date.now()): string {
	const ms = timeOf(value);
	if (!Number.isFinite(ms)) return MISSING;
	const s = (now - ms) / 1000;
	const ahead = s < 0;
	const size = Math.abs(s);
	// Under a minute it says so rather than counting seconds up in front of people.
	if (size < MINUTE) return ahead ? 'in <1m' : 'just now';
	if (size >= 30 * DAY) {
		const sameYear = new Date(ms).getFullYear() === new Date(now).getFullYear();
		return (sameYear ? formats.dayInYear : formats.date).format(ms);
	}
	const text =
		size < HOUR
			? `${Math.floor(size / MINUTE)}m`
			: size < DAY
				? `${Math.floor(size / HOUR)}h`
				: size < 7 * DAY
					? `${Math.floor(size / DAY)}d`
					: `${Math.floor(size / (7 * DAY))}w`;
	return ahead ? `in ${text}` : `${text} ago`;
}
