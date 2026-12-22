import { describe, expect, it } from 'vitest';
import {
	MISSING,
	ago,
	amount,
	bytes,
	compact,
	date,
	duration,
	money,
	num,
	percent,
	timeOf
} from './format.js';

describe('num', () => {
	it('is what compact writes under 1,000', () => {
		expect(compact(0.0042)).toBe('0.0042');
	});

	it('reads a time no Date can hold as missing', () => {
		expect(ago(9e15)).toBe(MISSING);
		expect(duration(86_399)).toBe('1d');
	});

	it('keeps three significant figures under 1, so a small value never reads as 0', () => {
		expect(num(0.0042)).toBe('0.0042');
		expect(num(0.012345)).toBe('0.0123');
		expect(num(-0.5)).toBe('-0.5');
		expect(num(0)).toBe('0');
	});

	it('groups thousands and keeps two decimals at most', () => {
		expect(num(1204880)).toBe('1,204,880');
		expect(num(3.14159)).toBe('3.14');
		expect(num(-0.5)).toBe('-0.5');
		expect(num(0)).toBe('0');
	});

	it('reads missing for nothing, NaN and infinity', () => {
		expect(num(null)).toBe(MISSING);
		expect(num(undefined)).toBe(MISSING);
		expect(num(NaN)).toBe(MISSING);
		expect(num(Infinity)).toBe(MISSING);
	});
});

describe('compact', () => {
	it('is num under a thousand, then short', () => {
		expect(compact(999)).toBe('999');
		expect(compact(1284)).toBe('1.28K');
		expect(compact(12_900)).toBe('12.9K');
		expect(compact(4_200_000)).toBe('4.2M');
		expect(compact(-1_300_000_000)).toBe('-1.3B');
		expect(compact(null)).toBe(MISSING);
	});
});

describe('amount', () => {
	it('keeps four figures at most and goes compact from 10,000', () => {
		expect(amount(88.25)).toBe('88.25');
		expect(amount(9999)).toBe('9,999');
		expect(amount(12_345)).toBe('12.3K');
	});
});

describe('money', () => {
	it('holds one precision when asked', () => {
		expect(money(61.9, 'USD', { cents: false })).toBe('$62');
		expect(money(312.4, 'USD', { cents: true })).toBe('$312.40');
		expect(money(2_500_000, 'USD', { cents: true })).toBe('$2.5M');
	});

	it('keeps a currency with no minor unit whole', () => {
		expect(money(41, 'JPY')).toBe('¥41');
	});

	it('takes a blank currency as USD and writes a code that is no currency as given', () => {
		expect(money(12, '')).toBe('$12.00');
		expect(money(12, 'US$')).toBe('12 US$');
	});

	it('shows cents under 100, whole amounts above, compact from a million', () => {
		expect(money(41.2)).toBe('$41.20');
		expect(money(412.5)).toBe('$413');
		expect(money(1_250_000)).toBe('$1.25M');
		expect(money(-3)).toBe('-$3.00');
	});

	it('writes other currencies by their code, NTD as TWD', () => {
		expect(money(1200, 'NTD')).toBe(money(1200, 'TWD'));
		expect(money(1200, 'twd')).toBe('NT$1,200');
		expect(money(12, 'EUR')).toBe('€12.00');
		expect(money(undefined)).toBe(MISSING);
	});
});

describe('bytes', () => {
	it('uses decimal units, one decimal under ten', () => {
		expect(bytes(812)).toBe('812 B');
		expect(bytes(4_200_000)).toBe('4.2 MB');
		expect(bytes(1.3e12)).toBe('1.3 TB');
		expect(bytes(12_000)).toBe('12 KB');
		expect(bytes(-2048)).toBe('-2.0 KB');
	});

	it('goes a unit up rather than write 1000 of one, and stops at PB', () => {
		expect(bytes(999_600)).toBe('1.0 MB');
		expect(bytes(9_960)).toBe('10 KB');
		expect(bytes(5e18)).toBe('5000 PB');
		expect(bytes(NaN)).toBe(MISSING);
	});
});

describe('duration', () => {
	it('names its two largest units', () => {
		expect(duration(42)).toBe('42s');
		expect(duration(200)).toBe('3m 20s');
		expect(duration(240)).toBe('4m');
		expect(duration(1080)).toBe('18m');
		expect(duration(12_000)).toBe('3h 20m');
		expect(duration(7200)).toBe('2h');
		expect(duration(187_200)).toBe('2d 4h');
	});

	it('rounds up into the next unit, never 60m or 24h', () => {
		expect(duration(3590)).toBe('1h');
		expect(duration(7199)).toBe('2h');
		expect(duration(86_399)).toBe('1d');
		expect(duration(2 * 86_400 - 60)).toBe('2d');
	});

	it('reads missing for a negative or missing length', () => {
		expect(duration(-1)).toBe(MISSING);
		expect(duration(null)).toBe(MISSING);
	});
});

describe('percent', () => {
	it('rounds, never to 0% or 100% from a sliver', () => {
		expect(percent(0.832)).toBe('83%');
		expect(percent(0.004)).toBe('<1%');
		expect(percent(0.996)).toBe('>99%');
		expect(percent(1)).toBe('100%');
		expect(percent(null)).toBe(MISSING);
	});
});

describe('date', () => {
	const noon = Date.UTC(2026, 11, 22, 12, 5);

	it('writes the day, and in UTC its time', () => {
		expect(date(new Date(2026, 11, 22, 9))).toBe('Dec 22, 2026');
		expect(date(noon, { utc: true, time: true })).toBe('Dec 22, 2026, 12:05');
		expect(date(noon, { utc: true })).toBe('Dec 22, 2026');
	});

	it('takes a Date, milliseconds or an ISO string alike', () => {
		const iso = '2026-12-22T12:05:00Z';
		expect(date(iso, { utc: true })).toBe(date(noon, { utc: true }));
		expect(date(new Date(noon), { utc: true })).toBe(date(noon, { utc: true }));
		expect(timeOf(iso)).toBe(noon);
	});

	it('writes local time on a 24 hour clock', () => {
		expect(date(new Date(2026, 0, 5, 15, 7), { time: true })).toBe('Jan 5, 2026, 15:07');
	});

	it('reads missing for an unreadable time', () => {
		expect(date('not a date')).toBe(MISSING);
		expect(date(null)).toBe(MISSING);
	});
});

describe('ago', () => {
	const now = Date.UTC(2026, 11, 22, 12);
	const before = (s: number) => now - s * 1000;

	it('counts back in the largest whole unit', () => {
		expect(ago(before(3), now)).toBe('just now');
		expect(ago(before(42), now)).toBe('just now');
		expect(ago(before(12 * 60), now)).toBe('12m ago');
		expect(ago(before(3 * 3600 + 59 * 60), now)).toBe('3h ago');
		expect(ago(before(2 * 86_400), now)).toBe('2d ago');
		expect(ago(before(15 * 86_400), now)).toBe('2w ago');
	});

	it('counts forward to a time ahead', () => {
		expect(ago(now + 12 * 60_000, now)).toBe('in 12m');
		expect(ago(now + 5000, now)).toBe('in <1m');
	});

	it('names the day from 30 days, with the year only when it differs', () => {
		expect(ago(new Date(2026, 10, 2, 12), now)).toBe('Nov 2');
		expect(ago(new Date(2025, 10, 2, 12), now)).toBe('Nov 2, 2025');
	});

	it('reads missing for an unreadable time', () => {
		expect(ago('soon', now)).toBe(MISSING);
	});
});
