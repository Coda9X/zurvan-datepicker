export function createDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
        throw new TypeError("Calendar date parts must be integers.");
    }
    const date = new Date(0);
    date.setUTCHours(12, 0, 0, 0);
    date.setUTCFullYear(year, month, day);
    const result = { year: date.getUTCFullYear(), month: date.getUTCMonth(), day: date.getUTCDate() };
    if (result.year !== year || result.month !== month || result.day !== day) {
        throw new RangeError("The calendar date does not exist.");
    }
    return result;
}
export function fromDate(date) {
    if (Number.isNaN(date.getTime()))
        throw new RangeError("Invalid date.");
    return createDate(date.getFullYear(), date.getMonth(), date.getDate());
}
export function toDate(date) {
    const result = new Date(0);
    result.setHours(12, 0, 0, 0);
    result.setFullYear(date.year, date.month, date.day);
    return result;
}
export function toUTCDate(date) {
    const result = new Date(0);
    result.setUTCHours(12, 0, 0, 0);
    result.setUTCFullYear(date.year, date.month, date.day);
    return result;
}
export function dateKey(date) {
    return date.year * 10000 + date.month * 100 + date.day;
}
export function compareDates(left, right) {
    return Math.sign(dateKey(left) - dateKey(right));
}
export function addDays(date, amount) {
    if (!Number.isInteger(amount))
        throw new TypeError("Day offset must be an integer.");
    const result = toUTCDate(date);
    result.setUTCDate(result.getUTCDate() + amount);
    if (!Number.isFinite(result.getTime()))
        throw new RangeError("Resulting calendar date is outside the supported range.");
    return { year: result.getUTCFullYear(), month: result.getUTCMonth(), day: result.getUTCDate() };
}
export function addMonths(date, amount) {
    if (!Number.isInteger(amount))
        throw new TypeError("Month offset must be an integer.");
    const absoluteMonth = date.year * 12 + date.month + amount;
    const year = Math.floor(absoluteMonth / 12);
    const month = ((absoluteMonth % 12) + 12) % 12;
    const lastDay = daysInMonth(year, month);
    return createDate(year, month, Math.min(date.day, lastDay));
}
export function startOfMonth(date) {
    return createDate(date.year, date.month, 1);
}
export function daysInMonth(year, month) {
    const result = new Date(0);
    result.setUTCHours(12, 0, 0, 0);
    result.setUTCFullYear(year, month + 1, 0);
    return result.getUTCDate();
}
export function weekday(date) {
    return toUTCDate(date).getUTCDay();
}
export function formatAccessibleDate(date, locale) {
    return new Intl.DateTimeFormat(locale, {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
    }).format(toUTCDate(date));
}
//# sourceMappingURL=date-utils.js.map