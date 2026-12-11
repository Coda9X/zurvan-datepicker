import { addDays, createDate, toUTCDate } from "./date-utils.js";
import type { CalendarDate } from "./types.js";

export interface CalendarParts { readonly year: number; readonly month: number; readonly day: number; }
const formatter = new Intl.DateTimeFormat("en-US-u-ca-persian-nu-latn", { year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC" });
const cache = new Map<string, CalendarDate>();

export function toPersianDate(date: CalendarDate): CalendarParts {
  const parts = formatter.formatToParts(toUTCDate(date));
  const value = (type: Intl.DateTimeFormatPartTypes): number => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month") - 1, day: value("day") };
}

export function fromPersianDate(year: number, month: number, day: number): CalendarDate {
  if (!Number.isInteger(year) || year < 1 || year > 9378 || !Number.isInteger(month) || month < 0 || month > 11 || !Number.isInteger(day) || day < 1) throw new RangeError("Invalid Persian calendar date.");
  const key = `${year}-${month}-${day}`;
  const cached = cache.get(key);
  if (cached) return cached;
  const start = persianYearStart(year);
  const nextStart = persianYearStart(year + 1);
  const isLeap = persianYearLength(start, nextStart) === 366;
  const lengths = [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, isLeap ? 30 : 29];
  const monthLength = lengths[month];
  if (monthLength === undefined || day > monthLength) throw new RangeError("Persian calendar date does not exist.");
  const offset = lengths.slice(0, month).reduce((sum, length) => sum + length, 0) + day - 1;
  const result = addDays(start, offset);
  cache.set(key, result);
  return result;
}

export function daysInPersianMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 0 || month > 11) throw new RangeError("Persian calendar month must be between 0 and 11.");
  if (month < 6) return 31;
  if (month < 11) return 30;
  return persianYearLength(persianYearStart(year), persianYearStart(year + 1)) === 366 ? 30 : 29;
}

function persianYearLength(start: CalendarDate, nextStart: CalendarDate): number {
  return (toUTCDate(nextStart).getTime() - toUTCDate(start).getTime()) / 86_400_000;
}

export function addPersianMonths(year: number, month: number, amount: number): CalendarParts {
  const absolute = year * 12 + month + amount;
  const nextYear = Math.floor(absolute / 12);
  const nextMonth = ((absolute % 12) + 12) % 12;
  return { year: nextYear, month: nextMonth, day: 1 };
}

function persianYearStart(year: number): CalendarDate {
  const approximateYear = year + 621;
  for (const candidateYear of [approximateYear, approximateYear + 1]) {
    const approximate = createDate(candidateYear, 2, 20);
    for (let shift = -3; shift <= 3; shift += 1) {
      const candidate = addDays(approximate, shift);
      const parts = toPersianDate(candidate);
      if (parts.year === year && parts.month === 0 && parts.day === 1) return candidate;
    }
  }
  throw new RangeError("Persian calendar year is outside the supported range.");
}
