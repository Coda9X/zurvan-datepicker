import { createDate, toUTCDate } from "./date-utils.js";
const monthNamesByLocale = new Map();
function getMonthNames(locale) {
    const cached = monthNamesByLocale.get(locale);
    if (cached)
        return cached;
    const formatter = new Intl.DateTimeFormat(locale, { month: "long" });
    const shortFormatter = new Intl.DateTimeFormat(locale, { month: "short" });
    const names = Array.from({ length: 12 }, (_, index) => {
        const date = new Date(Date.UTC(2000, index, 1, 12));
        return [formatter.format(date), shortFormatter.format(date).replace(/\.$/, "")]
            .map((name) => ({ name, index }));
    }).flat().sort((left, right) => right.name.length - left.name.length);
    monthNamesByLocale.set(locale, names);
    return names;
}
export function parseDateInput(value, locale = "en-US", customPattern) {
    const trimmed = value.trim();
    if (customPattern) {
        const parsed = parseCustomDate(trimmed, locale, customPattern);
        if (parsed)
            return parsed;
    }
    const iso = /^(\d{4})([-/.])(\d{1,2})\2(\d{1,2})$/.exec(trimmed);
    const numeric = /^(\d{1,2})([-/.])(\d{1,2})\2(\d{4})$/.exec(trimmed);
    if (/^\d{10}(?:\d{3})?$/.test(trimmed)) {
        const timestamp = Number(trimmed) * (trimmed.length === 10 ? 1000 : 1);
        const date = new Date(timestamp);
        if (!Number.isFinite(date.getTime()))
            return null;
        try {
            return createDate(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate());
        }
        catch {
            return null;
        }
    }
    let year;
    let month;
    let day;
    if (iso) {
        year = Number(iso[1]);
        month = Number(iso[3]);
        day = Number(iso[4]);
    }
    else if (numeric) {
        month = Number(numeric[1]);
        day = Number(numeric[3]);
        year = Number(numeric[4]);
    }
    else {
        const named = getMonthNames(locale).map(({ name, index }) => ({
            index,
            match: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\s+(\\d{1,2}),?\\s+(\\d{4})$`, "i").exec(trimmed),
        })).find((entry) => entry.match);
        if (!named?.match)
            return null;
        month = named.index + 1;
        day = Number(named.match[1]);
        year = Number(named.match[2]);
    }
    try {
        return createDate(year, month - 1, day);
    }
    catch {
        return null;
    }
}
function parseCustomDate(value, locale, pattern) {
    const tokens = /YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd/g;
    const names = getMonthNames(locale);
    const monthByName = new Map(names.map(({ name, index }) => [name.toLocaleLowerCase(locale), index + 1]));
    let source = "^";
    let lastIndex = 0;
    let yearGroup = 0;
    let monthGroup = 0;
    let dayGroup = 0;
    let weekdayGroup = 0;
    let weekdayToken = "";
    let group = 0;
    for (const token of pattern.matchAll(tokens)) {
        const index = token.index ?? 0;
        source += pattern.slice(lastIndex, index).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        const current = token[0];
        if (current === "YYYY" || current === "YY") {
            source += "(\\d{" + (current === "YYYY" ? "4" : "2") + "})";
            yearGroup = ++group;
        }
        else if (current === "MMMM" || current === "MMM") {
            const options = names.map(({ name }) => name).sort((left, right) => right.length - left.length);
            source += `(${options.map((name) => name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")).join("|")})`;
            monthGroup = ++group;
        }
        else if (current === "MM" || current === "M") {
            source += current === "MM" ? "(\\d{2})" : "(\\d{1,2})";
            monthGroup = ++group;
        }
        else if (current === "DD" || current === "D") {
            source += current === "DD" ? "(\\d{2})" : "(\\d{1,2})";
            dayGroup = ++group;
        }
        else if (current === "dddd" || current === "ddd") {
            source += "([\\p{L}.]+)";
            weekdayGroup = ++group;
            weekdayToken = current;
        }
        else {
            source += "(?:[\\p{L}.]+)";
        }
        lastIndex = index + current.length;
    }
    source += pattern.slice(lastIndex).replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "$";
    const match = new RegExp(source, "iu").exec(value);
    if (!match || !yearGroup || !monthGroup || !dayGroup)
        return null;
    const yearValue = Number(match[yearGroup]);
    const year = pattern.includes("YYYY") ? yearValue : yearValue + (yearValue < 70 ? 2000 : 1900);
    const monthValue = match[monthGroup];
    const month = Number.isNaN(Number(monthValue))
        ? monthByName.get(monthValue?.toLocaleLowerCase(locale) ?? "") ?? 0
        : Number(monthValue);
    try {
        const date = createDate(year, month - 1, Number(match[dayGroup]));
        if (weekdayGroup) {
            const expectedWeekday = new Intl.DateTimeFormat(locale, { weekday: weekdayToken === "dddd" ? "long" : "short", timeZone: "UTC" }).format(toUTCDate(date));
            if (expectedWeekday.toLocaleLowerCase(locale) !== match[weekdayGroup]?.toLocaleLowerCase(locale))
                return null;
        }
        return date;
    }
    catch {
        return null;
    }
}
export function toDateOnlyString(date) {
    return `${String(date.year).padStart(4, "0")}-${String(date.month + 1).padStart(2, "0")}-${String(date.day).padStart(2, "0")}`;
}
export function formatDate(date, locale, format) {
    const value = toUTCDate(date);
    const year = String(date.year).padStart(4, "0");
    const month = String(date.month + 1).padStart(2, "0");
    const day = String(date.day).padStart(2, "0");
    const timestamp = new Date(0);
    timestamp.setUTCFullYear(date.year, date.month, date.day);
    timestamp.setUTCHours(0, 0, 0, 0);
    switch (format) {
        case "localized":
            return new Intl.DateTimeFormat(locale, { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }).format(value);
        case "day-number":
            return String(date.day);
        case "short-month":
            return new Intl.DateTimeFormat(locale, { year: "numeric", month: "short", day: "numeric", timeZone: "UTC" }).format(value);
        case "numeric-slash":
            return `${month}/${day}/${year}`;
        case "numeric-dash":
            return `${month}-${day}-${year}`;
        case "iso":
            return `${year}-${month}-${day}`;
        case "unix-seconds":
            return String(timestamp.getTime() / 1000);
        case "unix-milliseconds":
            return String(timestamp.getTime());
        case "custom":
            return formatCustomDate(date, locale, "MMMM D, YYYY");
    }
}
export function formatCustomDate(date, locale, pattern) {
    const value = toUTCDate(date);
    const tokens = {
        YYYY: String(date.year).padStart(4, "0"), YY: String(date.year).slice(-2),
        MMMM: new Intl.DateTimeFormat(locale, { month: "long", timeZone: "UTC" }).format(value),
        MMM: new Intl.DateTimeFormat(locale, { month: "short", timeZone: "UTC" }).format(value),
        MM: String(date.month + 1).padStart(2, "0"), M: String(date.month + 1),
        DD: String(date.day).padStart(2, "0"), D: String(date.day),
        dddd: new Intl.DateTimeFormat(locale, { weekday: "long", timeZone: "UTC" }).format(value),
        ddd: new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(value),
    };
    return pattern.replace(/YYYY|YY|MMMM|MMM|MM|M|DD|D|dddd|ddd/g, (token) => tokens[token] ?? token);
}
//# sourceMappingURL=date-format.js.map