import assert from "node:assert/strict";
import test from "node:test";
import { formatDate, parseDateInput, toDateOnlyString } from "../../src/core/date-format.js";
import { createDate } from "../../src/core/date-utils.js";
test("date output formats use stable Gregorian fields", () => {
    const date = createDate(2026, 0, 8);
    assert.equal(formatDate(date, "en-US", "day-number"), "8");
    assert.equal(formatDate(date, "en-US", "numeric-slash"), "01/08/2026");
    assert.equal(formatDate(date, "en-US", "numeric-dash"), "01-08-2026");
    assert.equal(formatDate(date, "en-US", "iso"), "2026-01-08");
    assert.equal(formatDate(date, "en-US", "unix-seconds"), "1767830400");
    assert.equal(formatDate(date, "en-US", "unix-milliseconds"), "1767830400000");
    assert.equal(formatDate(date, "en-US", "localized"), "January 8, 2026");
    assert.equal(formatDate(date, "en-US", "short-month"), "Jan 8, 2026");
});
test("Unix output preserves Gregorian years below one hundred", () => {
    const date = createDate(42, 0, 8);
    assert.equal(formatDate(date, "en-US", "iso"), "0042-01-08");
    assert.equal(formatDate(date, "en-US", "unix-seconds"), String(Date.parse("0042-01-08T00:00:00.000Z") / 1000));
});
test("date-only input accepts ISO, alternate separators, numeric output, and localized output", () => {
    assert.deepEqual(parseDateInput("2026/09/25"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("2026.9.25"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("09/25/2026"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("September 25, 2026"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("1790294400"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("1790294400000"), createDate(2026, 8, 25));
    assert.deepEqual(parseDateInput("Friday, September 25, 2026", "en-US", "dddd, MMMM D, YYYY"), createDate(2026, 8, 25));
    assert.equal(parseDateInput("Thursday, September 25, 2026", "en-US", "dddd, MMMM D, YYYY"), null);
    assert.deepEqual(parseDateInput("25 Sep 2026", "en-US", "D MMM YYYY"), createDate(2026, 8, 25));
    assert.equal(parseDateInput("2025-02-29"), null);
    assert.equal(toDateOnlyString(createDate(2026, 8, 25)), "2026-09-25");
});
test("date-only form values do not depend on timezone conversion", () => {
    const date = createDate(2026, 8, 25);
    assert.equal(toDateOnlyString(date), "2026-09-25");
    assert.equal(formatDate(date, "en-US", "iso"), "2026-09-25");
});
//# sourceMappingURL=date-format.test.js.map