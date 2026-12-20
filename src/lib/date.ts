// All formatting and "today"/"current year" computations are pinned to
// Europe/Berlin. The production server runs in UTC, so without an explicit
// timeZone, timestamps (erstellt_am, storniert_am) would render in UTC and the
// belegnummer year could flip a day early around New Year.
export const BERLIN_TZ = "Europe/Berlin";

const ISO_DATE_PATTERN = /^(\d{4})-(\d{2})-(\d{2})$/;

export function isIsoCalendarDate(value: string): boolean {
	const match = ISO_DATE_PATTERN.exec(value);
	if (!match) return false;
	const year = Number(match[1]);
	const month = Number(match[2]);
	const day = Number(match[3]);
	if (year < 1 || month < 1 || month > 12 || day < 1) return false;
	const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
	return day <= daysInMonth;
}

function isoDateAtUtcNoon(value: string): Date {
	if (!isIsoCalendarDate(value)) {
		throw new RangeError(`Invalid ISO calendar date: ${value}`);
	}
	const [year, month, day] = value.split("-").map(Number);
	const date = new Date(0);
	date.setUTCFullYear(year, month - 1, day);
	date.setUTCHours(12, 0, 0, 0);
	return date;
}

function utcDateToIso(value: Date): string {
	return [
		String(value.getUTCFullYear()).padStart(4, "0"),
		String(value.getUTCMonth() + 1).padStart(2, "0"),
		String(value.getUTCDate()).padStart(2, "0"),
	].join("-");
}

export function addIsoCalendarDays(value: string, days: number): string {
	const date = isoDateAtUtcNoon(value);
	date.setUTCDate(date.getUTCDate() + days);
	return utcDateToIso(date);
}

export function isoCalendarDayDifference(
	later: string,
	earlier: string,
): number {
	return Math.round(
		(isoDateAtUtcNoon(later).getTime() - isoDateAtUtcNoon(earlier).getTime()) /
			86_400_000,
	);
}

const dateFormatter = new Intl.DateTimeFormat("de-DE", {
	timeZone: BERLIN_TZ,
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
});

const dateTimeFormatter = new Intl.DateTimeFormat("de-DE", {
	timeZone: BERLIN_TZ,
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
});

// yyyy-mm-dd date strings are stored without a time. Parsing them as UTC
// midnight and formatting in Berlin (a positive offset) keeps the same
// calendar day, so date-only values are unaffected by the timezone.
function toDate(value: Date | string): Date {
	return value instanceof Date ? value : new Date(value);
}

export function formatDateDe(value: Date | string): string {
	return dateFormatter.format(toDate(value));
}

export function formatDateTimeDe(value: Date | string): string {
	return dateTimeFormatter.format(toDate(value));
}

const dateTimeSecondsFormatter = new Intl.DateTimeFormat("de-DE", {
	timeZone: BERLIN_TZ,
	day: "2-digit",
	month: "2-digit",
	year: "numeric",
	hour: "2-digit",
	minute: "2-digit",
	second: "2-digit",
});

// Same shape as `formatDateTimeDe` plus seconds, for the audit trail where the
// order of two events in the same minute matters.
export function formatDateTimeSecondsDe(value: Date | string): string {
	return dateTimeSecondsFormatter.format(toDate(value));
}

const isoDateFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: BERLIN_TZ,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
});

// Current date in Berlin as yyyy-mm-dd.
export function todayIsoDate(now: Date = new Date()): string {
	return isoDateFormatter.format(now);
}

// Current calendar year in Berlin.
export function currentYearBerlin(now: Date = new Date()): number {
	return Number(
		new Intl.DateTimeFormat("en-CA", {
			timeZone: BERLIN_TZ,
			year: "numeric",
		}).format(now),
	);
}

const stampFormatter = new Intl.DateTimeFormat("en-CA", {
	timeZone: BERLIN_TZ,
	year: "numeric",
	month: "2-digit",
	day: "2-digit",
	hour: "2-digit",
	minute: "2-digit",
	hour12: false,
});

// Filename-safe Berlin timestamp, e.g. 2026-06-20_14-57.
export function formatFilenameStamp(value: Date): string {
	const parts = stampFormatter.formatToParts(value);
	const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
	return `${get("year")}-${get("month")}-${get("day")}_${get("hour")}-${get("minute")}`;
}

// Offset of Berlin local time against UTC at the given instant, in
// milliseconds. Positive in Germany (UTC+1 or UTC+2).
function berlinOffsetMs(at: Date): number {
	const parts = new Intl.DateTimeFormat("en-US", {
		timeZone: BERLIN_TZ,
		hourCycle: "h23",
		year: "numeric",
		month: "2-digit",
		day: "2-digit",
		hour: "2-digit",
		minute: "2-digit",
		second: "2-digit",
	}).formatToParts(at);
	const get = (type: string) =>
		Number(parts.find((p) => p.type === type)?.value ?? "0");
	const asUtc = Date.UTC(
		get("year"),
		get("month") - 1,
		get("day"),
		get("hour"),
		get("minute"),
		get("second"),
	);
	return asUtc - Math.floor(at.getTime() / 1000) * 1000;
}

// The instant at which the given Berlin calendar day begins. Needed wherever
// an external system (SumUp) filters by UTC timestamps while the club thinks
// in local days. Handles the DST switch by re-checking the offset once.
export function berlinDayStartUtc(isoDate: string): Date {
	if (!isIsoCalendarDate(isoDate)) {
		throw new RangeError(`Invalid ISO calendar date: ${isoDate}`);
	}
	const [year, month, day] = isoDate.split("-").map(Number);
	const guess = Date.UTC(year, month - 1, day);
	let result = guess - berlinOffsetMs(new Date(guess));
	const offsetAtResult = berlinOffsetMs(new Date(result));
	if (result + offsetAtResult !== guess) result = guess - offsetAtResult;
	return new Date(result);
}

// Half-open UTC range [from, to) covering one Berlin calendar day.
export function berlinDayRangeUtc(isoDate: string): { from: Date; to: Date } {
	return {
		from: berlinDayStartUtc(isoDate),
		to: berlinDayStartUtc(addIsoCalendarDays(isoDate, 1)),
	};
}

const weekdayFormatter = new Intl.DateTimeFormat("de-DE", {
	timeZone: BERLIN_TZ,
	weekday: "short",
});

// Kurzer Wochentag zu einem yyyy-mm-dd, etwa "Sa." für die SumUp-Übersicht.
export function formatWeekdayDe(isoDate: string): string {
	return weekdayFormatter.format(isoDateAtUtcNoon(isoDate));
}

const timeFormatter = new Intl.DateTimeFormat("de-DE", {
	timeZone: BERLIN_TZ,
	hour: "2-digit",
	minute: "2-digit",
});

// Uhrzeit in Berlin, etwa "18:42".
export function formatTimeDe(value: Date | string): string {
	return timeFormatter.format(toDate(value));
}

const berlinClock = new Intl.DateTimeFormat("de-DE", {
	hour: "2-digit",
	hourCycle: "h23",
	timeZone: BERLIN_TZ,
});
export function isTwoAmBerlin(date: Date) {
	return berlinClock
		.formatToParts(date)
		.some((part) => part.type === "hour" && part.value === "02");
}
