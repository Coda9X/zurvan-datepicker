import { createDate, toUTCDate } from "./date-utils.js";
import type { CalendarDate } from "./types.js";

export interface JapaneseCalendarParts {
  readonly era: string;
  readonly eraYear: number;
  readonly year: number;
  readonly gregorianYear: number;
  readonly month: number;
  readonly day: number;
}

const formatter = new Intl.DateTimeFormat("en-US-u-ca-japanese-nu-latn", {
  era: "short", year: "numeric", month: "numeric", day: "numeric", timeZone: "UTC",
});

const modernEraStarts = [
  { names: ["Meiji", "明治", "M"], year: 1868, month: 8, day: 8 },
  { names: ["Taisho", "大正", "T"], year: 1912, month: 6, day: 30 },
  { names: ["Showa", "昭和", "S"], year: 1926, month: 11, day: 25 },
  { names: ["Heisei", "平成", "H"], year: 1989, month: 0, day: 8 },
  { names: ["Reiwa", "令和", "R"], year: 2019, month: 4, day: 1 },
] as const;

export function toJapaneseDate(date: CalendarDate): JapaneseCalendarParts {
  const parts = formatter.formatToParts(toUTCDate(date));
  const part = (type: Intl.DateTimeFormatPartTypes): string => parts.find((item) => item.type === type)?.value ?? "";
  return {
    era: part("era"), eraYear: Number(part("year")), year: Number(part("year")), gregorianYear: date.year, month: date.month, day: date.day,
  };
}

export function fromJapaneseEraDate(era: string, eraYear: number, month: number, day: number): CalendarDate {
  if (!Number.isInteger(eraYear) || eraYear < 1 || eraYear > 999 || !Number.isInteger(month) || month < 1 || month > 12 || !Number.isInteger(day) || day < 1 || day > 31) {
    throw new RangeError("Invalid Japanese era date.");
  }
  const normalizedEra = era.toLocaleLowerCase("en-US");
  const start = modernEraStarts.find((item) => item.names.some((name) => name.toLocaleLowerCase("en-US") === normalizedEra));
  if (!start) throw new RangeError("Unsupported Japanese era.");
  const date = createDate(start.year + eraYear - 1, month - 1, day);
  const actual = toJapaneseDate(date);
  if (date.month !== month - 1 || date.day !== day || actual.eraYear !== eraYear) throw new RangeError("Invalid Japanese era date.");
  const eraStartDate = createDate(start.year, start.month, start.day);
  const eraIndex = modernEraStarts.indexOf(start);
  const nextEra = modernEraStarts[eraIndex + 1];
  if (date.year < eraStartDate.year || (date.year === eraStartDate.year && (date.month < eraStartDate.month || (date.month === eraStartDate.month && date.day < eraStartDate.day)))) throw new RangeError("Japanese era date precedes the era start.");
  if (nextEra) {
    const nextStartDate = createDate(nextEra.year, nextEra.month, nextEra.day);
    if (date.year > nextStartDate.year || (date.year === nextStartDate.year && (date.month > nextStartDate.month || (date.month === nextStartDate.month && date.day >= nextStartDate.day)))) throw new RangeError("Japanese era date follows the era end.");
  }
  return date;
}

export function japaneseEraLabel(date: CalendarDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, { era: "short", year: "numeric", calendar: "japanese", timeZone: "UTC" }).format(toUTCDate(date));
}
