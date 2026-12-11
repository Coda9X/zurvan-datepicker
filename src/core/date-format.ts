import { createDate, toUTCDate } from "./date-utils.js";
import type { CalendarDate, CalendarSystem, DateOutputFormat, NumberingSystem } from "./types.js";
import { fromPersianDate, toPersianDate } from "./persian-calendar.js";
import { fromIslamicDate, islamicMonthNames, toIslamicDate } from "./islamic-calendar.js";
import { fromHebrewDate, hebrewMonthNames, toHebrewDate } from "./hebrew-calendar.js";
import { fromJapaneseEraDate, toJapaneseDate } from "./japanese-calendar.js";

const monthNamesByLocale = new Map<string, readonly { readonly name: string; readonly index: number }[]>();
const persianMonthNames = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"] as const;
const romanizedPersianMonthNames = ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"] as const;
const hebrewScriptPersianMonthNames = ["פרוורדין", "אורדיבהשת", "חורדאד", "תיר", "מורדאד", "שהריוור", "מהר", "אבאן", "אזר", "די", "בהמן", "אספנד"] as const;

function getMonthNames(locale: string): readonly { readonly name: string; readonly index: number }[] {
  const cached = monthNamesByLocale.get(locale);
  if (cached) return cached;
  const formatter = new Intl.DateTimeFormat(locale, { month: "long", calendar: "gregory", timeZone: "UTC" });
  const shortFormatter = new Intl.DateTimeFormat(locale, { month: "short", calendar: "gregory", timeZone: "UTC" });
  const names = Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(2000, index, 1, 12));
    return [formatter.format(date), shortFormatter.format(date).replace(/\.$/, "")]
      .map((name) => ({ name, index }));
  }).flat().sort((left, right) => right.name.length - left.name.length);
  monthNamesByLocale.set(locale, names);
  return names;
}

export function parseDateInput(value: string, locale = "en-US", customPattern?: string, calendarSystem: CalendarSystem = "gregorian"): CalendarDate | null {
  const trimmed = normalizePersianText(normalizeDigits(value.trim()).replace(/[\u200e\u200f\u061c]/g, ""));
  if (/^\d{10}(?:\d{3})?$/.test(trimmed)) {
    const timestamp = Number(trimmed) * (trimmed.length === 10 ? 1000 : 1);
    const date = new Date(timestamp);
    if (!Number.isFinite(date.getTime())) return null;
    try { return createDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()); } catch { return null; }
  }
  if (calendarSystem === "persian") {
    const numericPersian = /^(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/.exec(trimmed);
    if (numericPersian) {
      try { return fromPersianDate(Number(numericPersian[1]), Number(numericPersian[2]) - 1, Number(numericPersian[3])); } catch { return null; }
    }
    const names = ["فروردین", "اردیبهشت", "خرداد", "تیر", "مرداد", "شهریور", "مهر", "آبان", "آذر", "دی", "بهمن", "اسفند"];
    const romanizedNames = ["Farvardin", "Ordibehesht", "Khordad", "Tir", "Mordad", "Shahrivar", "Mehr", "Aban", "Azar", "Dey", "Bahman", "Esfand"];
    const normalized = normalizePersianText(trimmed);
    const dayFirst = /^(\d{1,2})\s+(.+?)\s*[،,]?\s*(\d{1,4})$/.exec(normalized);
    const monthFirst = /^(.+?)\s+(\d{1,2})\s*[،,]?\s*(\d{1,4})$/.exec(normalized);
    const namedPersian = dayFirst ? { day: dayFirst[1], month: dayFirst[2], year: dayFirst[3] } : monthFirst ? { day: monthFirst[2], month: monthFirst[1], year: monthFirst[3] } : null;
    if (namedPersian) {
      const monthName = namedPersian.month?.toLocaleLowerCase(locale) ?? "";
      const month = [...names, ...romanizedNames].findIndex((name) => normalizePersianText(name).toLocaleLowerCase(locale) === monthName) % 12;
      const monthExists = [...names, ...romanizedNames].some((name) => normalizePersianText(name).toLocaleLowerCase(locale) === monthName);
      if (monthExists) {
        try { return fromPersianDate(Number(namedPersian.year), month, Number(namedPersian.day)); } catch { return null; }
      }
    }
    return null;
  }
  if (calendarSystem === "islamic") {
    const numericIslamic = /^(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/.exec(trimmed);
    if (numericIslamic) {
      try { return fromIslamicDate(Number(numericIslamic[1]), Number(numericIslamic[2]) - 1, Number(numericIslamic[3])); } catch { return null; }
    }
    const monthNames = islamicMonthNames(locale);
    const named = /^(?:(\d{1,2})\s+(.+?)\s*[،,]?\s*(\d{1,4})|(.+?)\s+(\d{1,2})[،,]?\s*(\d{1,4}))$/.exec(trimmed);
    if (named) {
      const day = Number(named[1] ?? named[5]);
      const monthName = (named[2] ?? named[4] ?? "").toLocaleLowerCase(locale);
      const year = Number(named[3] ?? named[6]);
      const month = monthNames.findIndex((name) => normalizePersianText(name).toLocaleLowerCase(locale) === normalizePersianText(monthName).toLocaleLowerCase(locale));
      if (month >= 0) {
        try { return fromIslamicDate(year, month, day); } catch { return null; }
      }
    }
    if (customPattern) return parseCustomDate(trimmed, locale, customPattern, "islamic");
    return null;
  }
  if (calendarSystem === "hebrew") {
    const numeric = /^(\d{1,4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/.exec(trimmed);
    if (numeric) { try { return fromHebrewDate(Number(numeric[1]), Number(numeric[2]) - 1, Number(numeric[3])); } catch { return null; } }
    const named = /^(?:(\d{1,2})\s+ב?(.+?)\s*[،,]?\s*(\d{1,4})|ב?(.+?)\s+(\d{1,2})[،,]?\s*(\d{1,4}))$/.exec(trimmed);
    if (named) {
      const day = Number(named[1] ?? named[5]);
      const monthName = (named[2] ?? named[4] ?? "").toLocaleLowerCase(locale);
      const year = Number(named[3] ?? named[6]);
      const month = hebrewMonthNames(locale, year).findIndex((name) => name.toLocaleLowerCase(locale) === monthName);
      if (month >= 0) { try { return fromHebrewDate(year, month, day); } catch { return null; } }
    }
    if (customPattern) return parseCustomDate(trimmed, locale, customPattern, "hebrew");
    return null;
  }
  if (calendarSystem === "japanese") {
    const named = /^(令和|平成|昭和|大正|明治|Reiwa|Heisei|Showa|Taisho|Meiji)\s*(元|\d{1,3})\s*年?\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?$/.exec(trimmed);
    if (named) {
      try { return fromJapaneseEraDate(named[1] ?? "", named[2] === "元" ? 1 : Number(named[2]), Number(named[3]), Number(named[4])); } catch { return null; }
    }
    const eraNumeric = /^(令和|平成|昭和|大正|明治|Reiwa|Heisei|Showa|Taisho|Meiji|R|H|S|T|M)\s*(元|\d{1,3})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})$/i.exec(trimmed);
    if (eraNumeric) {
      try { return fromJapaneseEraDate(eraNumeric[1] ?? "", eraNumeric[2] === "元" ? 1 : Number(eraNumeric[2]), Number(eraNumeric[3]), Number(eraNumeric[4])); } catch { return null; }
    }
    if (customPattern) return parseCustomDate(trimmed, locale, customPattern, "japanese");
    return null;
  }
  if (customPattern) {
    const parsed = parseCustomDate(trimmed, locale, customPattern);
    if (parsed) return parsed;
  }
  const iso = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(trimmed);
  const numeric = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/.exec(trimmed);
  let year: number;
  let month: number;
  let day: number;
  if (iso) {
    year = Number(iso[1]);
    month = Number(iso[3]);
    day = Number(iso[4]);
  } else if (numeric) {
    month = Number(numeric[1]);
    day = Number(numeric[3]);
    year = Number(numeric[4]);
  } else {
    const named = getMonthNames(locale).map(({ name, index }) => ({
      index,
      match: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(\\d{1,2}),?\\s+(\\d{4})$`, "i").exec(trimmed),
    })).find((entry) => entry.match);
    const localized = named?.match ? named : getMonthNames(locale).map(({ name, index }) => ({
      index,
      match: new RegExp(`^(\\d{1,2})\\s+${name.replace(/[.*+?^${}()|[\\]\\]/g, "\\$&")}\\s*[،,]?\\s*(\\d{4})$`, "iu").exec(trimmed),
    })).find((entry) => entry.match);
    if (!localized?.match) return null;
    month = localized.index + 1;
    day = Number(localized.match[1]);
    year = Number(localized.match[2]);
  }
  try {
    return createDate(year, month - 1, day);
  } catch {
    return null;
  }
}

function normalizeDigits(value: string): string {
  return value.replace(/[۰-۹٠-٩]/g, (digit) => {
    const code = digit.charCodeAt(0);
    const digitCode = code >= 0x660 && code <= 0x669 ? code - 0x660 : code - 0x6f0;
    return String.fromCharCode(digitCode + 0x30);
  }).replace(/[يى]/g, "ی").replace(/ك/g, "ک");
}

function normalizePersianText(value: string): string {
  return value.normalize("NFKC").replace(/[\u200c\u0640\u0654\u0655]/g, "").replace(/[يى]/g, "ی").replace(/ك/g, "ک");
}

function japaneseEra(date: CalendarDate, locale: string): string {
  return new Intl.DateTimeFormat(locale, { era: "short", calendar: "japanese", timeZone: "UTC" })
    .formatToParts(toUTCDate(date)).find((part) => part.type === "era")?.value ?? toJapaneseDate(date).era;
}

function parseCustomDate(value: string, locale: string, pattern: string, calendarSystem: CalendarSystem = "gregorian"): CalendarDate | null {
  const tokens = /YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|G/g;
  const names = calendarSystem === "islamic"
    ? islamicMonthNames(locale).map((name, index) => ({ name, index }))
    : calendarSystem === "hebrew" ? hebrewMonthNames(locale, 5787).map((name, index) => ({ name, index }))
    : getMonthNames(locale);
  const monthByName = new Map(names.map(({ name, index }) => [name.toLocaleLowerCase(locale), index + 1]));
  let source = "^";
  let lastIndex = 0;
  let yearGroup = 0;
  let monthGroup = 0;
  let dayGroup = 0;
  let weekdayGroup = 0;
  let weekdayToken = "";
  let eraGroup = 0;
  let group = 0;
  for (const token of pattern.matchAll(tokens)) {
    const index = token.index ?? 0;
    source += pattern.slice(lastIndex, index).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const current = token[0];
    if (current === "YYYY" || current === "YY") {
      source += "(\\d{" + (current === "YYYY" ? "4" : "2") + "})";
      yearGroup = ++group;
    } else if (current === "MMMM" || current === "MMM") {
      const options = names.map(({ name }) => name).sort((left, right) => right.length - left.length);
      source += `(${options.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;
      monthGroup = ++group;
    } else if (current === "MM" || current === "M") {
      source += current === "MM" ? "(\\d{2})" : "(\\d{1,2})";
      monthGroup = ++group;
    } else if (current === "DD" || current === "D") {
      source += current === "DD" ? "(\\d{2})" : "(\\d{1,2})";
      dayGroup = ++group;
    } else if (current === "dddd" || current === "ddd") {
      source += "([\\p{L}.]+)";
      weekdayGroup = ++group;
      weekdayToken = current;
    } else if (current === "G") {
      source += "([\\p{L}.]+)";
      eraGroup = ++group;
    } else {
      source += "(?:[\\p{L}.]+)";
    }
    lastIndex = index + current.length;
  }
  source += pattern.slice(lastIndex).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
  const match = new RegExp(source, "iu").exec(value);
  if (!match || !yearGroup || !monthGroup || !dayGroup) return null;
  const yearValue = Number(match[yearGroup]);
  const year = pattern.includes("YYYY") ? yearValue : yearValue + (yearValue < 70 ? 2000 : 1900);
  const monthValue = match[monthGroup];
  const month = Number.isNaN(Number(monthValue))
    ? calendarSystem === "hebrew"
      ? hebrewMonthNames(locale, year).findIndex((name) => name.toLocaleLowerCase(locale) === monthValue?.toLocaleLowerCase(locale)) + 1
      : monthByName.get(monthValue?.toLocaleLowerCase(locale) ?? "") ?? 0
    : Number(monthValue);
  try {
    const day = Number(match[dayGroup]);
    const date = calendarSystem === "japanese" && eraGroup
      ? fromJapaneseEraDate(match[eraGroup] ?? "", year, month, day)
      : calendarSystem === "islamic"
      ? fromIslamicDate(year, month - 1, day)
      : calendarSystem === "hebrew" ? fromHebrewDate(year, month - 1, day) : createDate(year, month - 1, day);
    if (weekdayGroup) {
      const expectedWeekday = new Intl.DateTimeFormat(locale, { weekday: weekdayToken === "dddd" ? "long" : "short", timeZone: "UTC" }).format(toUTCDate(date));
      if (expectedWeekday.toLocaleLowerCase(locale) !== match[weekdayGroup]?.toLocaleLowerCase(locale)) return null;
    }
    return date;
  } catch {
    return null;
  }
}

export function toDateOnlyString(date: CalendarDate): string {
  return `${String(date.year).padStart(4, "0")}-${String(date.month + 1).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}

export function formatDate(date: CalendarDate, locale: string, format: DateOutputFormat, numberingSystem: NumberingSystem = "locale", calendarSystem: CalendarSystem = "gregorian"): string {
  const value = toUTCDate(date);
  const isPersian = locale.startsWith("fa");
  const latn = numberingSystem === "latn";
  const number = new Intl.NumberFormat(locale, { useGrouping: false, ...(latn ? { numberingSystem: "latn" } : {}) });
  const zero = number.format(0);
  const calendarParts = calendarSystem === "persian" ? toPersianDate(date)
    : calendarSystem === "islamic" ? toIslamicDate(date)
    : calendarSystem === "hebrew" ? toHebrewDate(date)
    : calendarSystem === "japanese" ? toJapaneseDate(date) : { year: date.year, month: date.month, day: date.day };
  const localized = (part: number, width = 1): string => number.format(part).padStart(width, zero);
  const year = localized(calendarParts.year, calendarSystem === "japanese" ? 1 : 4);
  const month = localized(calendarParts.month + 1, 2);
  const day = localized(calendarParts.day, 2);
  const timestamp = new Date(0);
  timestamp.setUTCFullYear(date.year, date.month, date.day);
  timestamp.setUTCHours(0, 0, 0, 0);

  switch (format) {
    case "localized": {
      if (calendarSystem === "persian") {
        const parts = new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC", calendar: "persian", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value);
        return parts.map((part) => part.type === "era" ? "" : part.type === "month" ? (isPersian ? persianMonthNames[calendarParts.month] : locale.startsWith("he") ? hebrewScriptPersianMonthNames[calendarParts.month] : locale.startsWith("ar") ? persianMonthNames[calendarParts.month] : romanizedPersianMonthNames[calendarParts.month]) : part.type === "day" ? localized(calendarParts.day) : part.type === "year" ? localized(calendarParts.year) : part.value).join("").trim();
      }
      if (calendarSystem === "islamic") {
        return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC", calendar: "islamic-umalqura", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value).filter((part) => part.type !== "era").map((part) => part.value).join("").trim();
      }
      if (calendarSystem === "hebrew") return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC", calendar: "hebrew", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value).filter((part) => part.type !== "era").map((part) => part.value).join("").trim();
      if (calendarSystem === "japanese") return new Intl.DateTimeFormat(locale, { era: "short", year: "numeric", month: "long", day: "numeric", timeZone: "UTC", calendar: "japanese", ...(latn ? { numberingSystem: "latn" } : {}) }).format(value);
      return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", calendar: "gregory", timeZone: "UTC", ...(latn ? { numberingSystem: "latn" } : {}) }).format(value);
    }
    case "day-number":
      return localized(calendarParts.day);
    case "short-month": {
      if (calendarSystem === "persian") {
        const parts = new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC", calendar: "persian", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value);
        return parts.map((part) => part.type === "era" ? "" : part.type === "month" ? (isPersian ? persianMonthNames[calendarParts.month] : locale.startsWith("he") ? hebrewScriptPersianMonthNames[calendarParts.month] : locale.startsWith("ar") ? persianMonthNames[calendarParts.month] : romanizedPersianMonthNames[calendarParts.month]?.slice(0, 3) ?? "") : part.type === "day" ? localized(calendarParts.day) : part.type === "year" ? localized(calendarParts.year) : part.value).join("").trim();
      }
      if (calendarSystem === "islamic") {
        return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC", calendar: "islamic-umalqura", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value).filter((part) => part.type !== "era").map((part) => part.value).join("").trim();
      }
      if (calendarSystem === "hebrew") return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC", calendar: "hebrew", ...(latn ? { numberingSystem: "latn" } : {}) }).formatToParts(value).filter((part) => part.type !== "era").map((part) => part.value).join("").trim();
      if (calendarSystem === "japanese") return new Intl.DateTimeFormat(locale, { era: "short", year: "numeric", month: "short", day: "numeric", timeZone: "UTC", calendar: "japanese", ...(latn ? { numberingSystem: "latn" } : {}) }).format(value);
      return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", calendar: "gregory", timeZone: "UTC", ...(latn ? { numberingSystem: "latn" } : {}) }).format(value);
    }
    case "numeric-slash":
      return calendarSystem === "japanese" ? `${japaneseEra(date, locale)}${year}/${month}/${day}` : isPersian || calendarSystem !== "gregorian" ? `${year}/${month}/${day}` : `${month}/${day}/${year}`;
    case "numeric-dash":
      return calendarSystem === "japanese" ? `${japaneseEra(date, locale)}${year}-${month}-${day}` : isPersian || calendarSystem !== "gregorian" ? `${year}-${month}-${day}` : `${month}-${day}-${year}`;
    case "iso":
      return `${localized(date.year, 4)}-${localized(date.month + 1, 2)}-${localized(date.day, 2)}`;
    case "unix-seconds":
      return number.format(timestamp.getTime() / 1000);
    case "unix-milliseconds":
      return number.format(timestamp.getTime());
    case "custom":
      return formatCustomDate(date, locale, calendarSystem === "japanese" ? locale.startsWith("ja") ? "GYYYY年M月D日" : "G YYYY-MM-DD" : isPersian ? "MMMM D، YYYY" : "MMMM D, YYYY", numberingSystem, calendarSystem);
  }
}

export function formatCustomDate(date: CalendarDate, locale: string, pattern: string, numberingSystem: NumberingSystem = "locale", calendarSystem: CalendarSystem = "gregorian"): string {
  const value = toUTCDate(date);
  const latn = numberingSystem === "latn";
  const number = new Intl.NumberFormat(locale, { useGrouping: false, ...(latn ? { numberingSystem: "latn" } : {}) });
  const zero = number.format(0);
  const calendarParts = calendarSystem === "persian" ? toPersianDate(date)
    : calendarSystem === "islamic" ? toIslamicDate(date)
    : calendarSystem === "hebrew" ? toHebrewDate(date)
    : calendarSystem === "japanese" ? toJapaneseDate(date) : { year: date.year, month: date.month, day: date.day };
  const monthNames = calendarSystem === "persian" ? (locale.startsWith("fa") || locale.startsWith("ar") ? persianMonthNames : romanizedPersianMonthNames)
    : calendarSystem === "islamic" ? islamicMonthNames(locale, calendarParts.year)
    : calendarSystem === "hebrew" ? hebrewMonthNames(locale, calendarParts.year) : null;
  const monthName = monthNames?.[calendarParts.month];
  const tokens: Readonly<Record<string, string>> = {
    YYYY: number.format(calendarParts.year).padStart(calendarSystem === "japanese" ? 1 : 4, zero), YY: number.format(calendarParts.year % 100).padStart(2, zero),
    MMMM: monthName ?? new Intl.DateTimeFormat(locale, { month: "long", calendar: "gregory", timeZone: "UTC" }).format(value),
    MMM: monthName ? monthName.slice(0, 3) : new Intl.DateTimeFormat(locale, { month: "short", calendar: "gregory", timeZone: "UTC" }).format(value),
    MM: number.format(calendarParts.month + 1).padStart(2, zero), M: number.format(calendarParts.month + 1),
    DD: number.format(calendarParts.day).padStart(2, zero), D: number.format(calendarParts.day),
    dddd: new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(value),
    ddd: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(value),
    G: calendarSystem === "japanese" ? japaneseEra(date, locale) : "",
  };
  return pattern.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd|G/g, (token) => tokens[token] ?? token);
}
