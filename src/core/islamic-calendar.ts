import { addDays, createDate, toUTCDate } from "./date-utils.js";
import type { CalendarDate } from "./types.js";

export interface IslamicCalendarParts { readonly year: number; readonly month: number; readonly day: number; }

const formatter = new Intl.DateTimeFormat("en-US-u-ca-islamic-umalqura-nu-latn", {
  year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC",
});
const cache = new Map<string, CalendarDate>();
const epoch = createDate(622, 6, 19);

export function supportsIslamicCalendar(): boolean {
  return formatter.resolvedOptions().calendar === "islamic-umalqura";
}

export function toIslamicDate(date: CalendarDate): IslamicCalendarParts {
  const parts = formatter.formatToParts(toUTCDate(date));
  const value = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month") - 1, day: value("day") };
}

export function fromIslamicDate(year: number, month: number, day: number): CalendarDate {
  if (!Number.isInteger(year) || year < 1 || year > 1601 || !Number.isInteger(month) || month < 0 || month > 11 || !Number.isInteger(day) || day < 1) {
    throw new RangeError("Invalid Islamic calendar date.");
  }
  const key = `${year}-${month}-${day}`;
  const cached = cache.get(key);
  if (cached) return cached;

  const offset = Math.round((year - 1) * 354.367 + month * 29.5306 + day - 1);
  const estimate = addDays(epoch, offset);
  for (let shift = -45; shift <= 45; shift += 1) {
    const candidate = addDays(estimate, shift);
    const parts = toIslamicDate(candidate);
    if (parts.year === year && parts.month === month && parts.day === day) {
      cache.set(key, candidate);
      return candidate;
    }
  }
  throw new RangeError("Islamic calendar date is outside the supported Umm al-Qura range.");
}

export function daysInIslamicMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 0 || month > 11) throw new RangeError("Islamic calendar month must be between 0 and 11.");
  const start = fromIslamicDate(year, month, 1);
  const next = month === 11 ? fromIslamicDate(year + 1, 0, 1) : fromIslamicDate(year, month + 1, 1);
  return (toUTCDate(next).getTime() - toUTCDate(start).getTime()) / 86_400_000;
}

export function addIslamicMonths(year: number, month: number, amount: number): IslamicCalendarParts {
  if (!Number.isInteger(amount)) throw new TypeError("Month offset must be an integer.");
  const absolute = (year - 1) * 12 + month + amount;
  const nextYear = Math.floor(absolute / 12) + 1;
  return { year: nextYear, month: ((absolute % 12) + 12) % 12, day: 1 };
}

export function islamicMonthNames(locale: string, year = 1447): readonly string[] {
  return Array.from({ length: 12 }, (_, month) => {
    const date = fromIslamicDate(year, month, 1);
    return new Intl.DateTimeFormat(locale, { month: "long", calendar: "islamic-umalqura", timeZone: "UTC" }).format(toUTCDate(date));
  });
}
