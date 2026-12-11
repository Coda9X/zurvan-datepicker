import assert from "node:assert/strict";
import test from "node:test";
import { formatDate, parseDateInput } from "../../src/core/date-format.js";
import { addDays, createDate, formatAccessibleDate } from "../../src/core/date-utils.js";
import { addPersianMonths, daysInPersianMonth, fromPersianDate, toPersianDate } from "../../src/core/persian-calendar.js";
test("Persian calendar converts Nowruz boundaries and round trips date-only values", () => {
    assert.deepEqual(toPersianDate(createDate(2024, 2, 20)), { year: 1403, month: 0, day: 1 });
    assert.deepEqual(toPersianDate(createDate(2025, 2, 20)), { year: 1403, month: 11, day: 30 });
    assert.deepEqual(toPersianDate(createDate(2025, 2, 21)), { year: 1404, month: 0, day: 1 });
    for (const date of [createDate(622, 2, 21), createDate(2024, 1, 29), createDate(2025, 2, 20), createDate(2026, 11, 31)]) {
        const parts = toPersianDate(date);
        assert.deepEqual(fromPersianDate(parts.year, parts.month, parts.day), date);
    }
});
test("Persian month lengths and navigation respect leap years", () => {
    assert.deepEqual(Array.from({ length: 12 }, (_, month) => daysInPersianMonth(1403, month)), [31, 31, 31, 31, 31, 31, 30, 30, 30, 30, 30, 30]);
    assert.equal(daysInPersianMonth(1404, 11), 29);
    assert.throws(() => fromPersianDate(1404, 11, 30), RangeError);
    assert.deepEqual(addPersianMonths(1404, 11, 1), { year: 1405, month: 0, day: 1 });
    assert.deepEqual(toPersianDate(addDays(fromPersianDate(1403, 11, 30), 1)), { year: 1404, month: 0, day: 1 });
});
test("Persian typed dates and output formats keep canonical values Gregorian", () => {
    const date = createDate(2025, 2, 21);
    assert.deepEqual(parseDateInput("۱۴۰۴/۰۱/۰۱", "fa-IR", undefined, "persian"), date);
    assert.deepEqual(parseDateInput("1404-01-01", "en-US", undefined, "persian"), date);
    assert.deepEqual(parseDateInput("Farvardin 1, 1404", "en-US", undefined, "persian"), date);
    assert.deepEqual(parseDateInput("۱ فروردین ۱۴۰۴", "fa-IR", undefined, "persian"), date);
    assert.equal(parseDateInput("1404/12/30", "fa-IR", undefined, "persian"), null);
    assert.equal(formatDate(date, "en-US", "numeric-slash", "latn", "persian"), "1404/01/01");
    assert.equal(formatDate(date, "en-US", "iso", "latn", "persian"), "2025-03-21");
    assert.match(formatDate(date, "fa-IR", "localized", "latn", "persian"), /۱۴۰۴|1404/);
    assert.equal(formatAccessibleDate(date, "en-US", "latn", "persian"), "Friday, Farvardin 1, 1404");
});
//# sourceMappingURL=persian-calendar.test.js.map