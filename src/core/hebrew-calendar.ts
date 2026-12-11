import { addDays, createDate, toUTCDate } from "./date-utils.js";
import type { CalendarDate } from "./types.js";

export interface HebrewCalendarParts { readonly year: number; readonly month: number; readonly day: number; }
const formatter = new Intl.DateTimeFormat("en-US-u-ca-hebrew-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });
const englishMonthFormatter = new Intl.DateTimeFormat("en-US-u-ca-hebrew", { month: "long", timeZone: "UTC" });
const cache = new Map<string, CalendarDate>();
const monthNamesCache = new Map<string, readonly string[]>();

export function toHebrewDate(date: CalendarDate): HebrewCalendarParts {
  const parts = formatter.formatToParts(toUTCDate(date));
  const value = (type: Intl.DateTimeFormatPartTypes): string => parts.find((part) => part.type === type)?.value ?? "";
  const year = Number(value("year"));
  const englishMonth = englishMonthFormatter.format(toUTCDate(date));
  const month = hebrewMonthNames("en", year).indexOf(englishMonth);
  return { year, month, day: Number(value("day")) };
}

export function hebrewMonthNames(locale: string, year: number): readonly string[] {
  const key = `${locale}:${year}`;
  const cached = monthNamesCache.get(key);
  if (cached) return cached;
  const gregorianYear = year - 3761;
  const searchStart = createDate(gregorianYear, 8, 1);
  const names: string[] = [];
  const seen = new Set<string>();
  const monthFormatter = new Intl.DateTimeFormat(locale, { month: "long", calendar: "hebrew", timeZone: "UTC" });
  const englishFormatter = new Intl.DateTimeFormat("en-US-u-ca-hebrew", { month: "long", timeZone: "UTC" });
  for (let offset = -35; offset < 400 && names.length < 13; offset += 1) {
    const candidate = addDays(searchStart, offset);
    const parts = formatter.formatToParts(toUTCDate(candidate));
    if (Number(parts.find((part) => part.type === "year")?.value) === year) {
      const monthCode = englishFormatter.format(toUTCDate(candidate));
      if (!seen.has(monthCode)) {
        seen.add(monthCode);
        names.push(monthFormatter.format(toUTCDate(candidate)));
      }
    }
  }
  if (names.length < 12 || names.length > 13) throw new RangeError("Hebrew calendar year is outside the supported range.");
  monthNamesCache.set(key, names);
  return names;
}

export function fromHebrewDate(year: number, month: number, day: number): CalendarDate {
  if (!Number.isInteger(year) || year < 1 || year > 9999 || !Number.isInteger(month) || month < 0 || month > 12 || !Number.isInteger(day) || day < 1) throw new RangeError("Invalid Hebrew calendar date.");
  const key = `${year}-${month}-${day}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const start = createDate(year - 3761, 8, 1);
  for (let offset = -35; offset < 400; offset += 1) {
    const candidate = addDays(start, offset);
    const parts = toHebrewDate(candidate);
    if (parts.year === year && parts.month === month && parts.day === day) {
      cache.set(key, candidate);
      return candidate;
    }
  }
  throw new RangeError("Hebrew calendar date does not exist.");
}

export function daysInHebrewMonth(year: number, month: number): number {
  const start = fromHebrewDate(year, month, 1);
  const next = month + 1 < hebrewMonthNames("en", year).length ? fromHebrewDate(year, month + 1, 1) : fromHebrewDate(year + 1, 0, 1);
  return (toUTCDate(next).getTime() - toUTCDate(start).getTime()) / 86_400_000;
}

export function addHebrewMonths(year: number, month: number, amount: number): HebrewCalendarParts {
  if (!Number.isInteger(amount)) throw new TypeError("Month offset must be an integer.");
  let date = fromHebrewDate(year, month, 1);
  const direction = Math.sign(amount);
  for (let step = 0; step < Math.abs(amount); step += 1) {
    const parts = toHebrewDate(date);
    const nextMonth = parts.month + direction;
    date = nextMonth < 0 ? fromHebrewDate(parts.year - 1, hebrewMonthNames("en", parts.year - 1).length - 1, 1)
      : nextMonth >= hebrewMonthNames("en", parts.year).length ? fromHebrewDate(parts.year + 1, 0, 1)
        : fromHebrewDate(parts.year, nextMonth, 1);
  }
  return toHebrewDate(date);
}
