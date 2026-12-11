import assert from "node:assert/strict";
import test from "node:test";
import { createDate } from "../../src/core/date-utils.js";
import { formatDate, formatCustomDate, parseDateInput } from "../../src/core/date-format.js";
import { addHebrewMonths, daysInHebrewMonth, fromHebrewDate, hebrewMonthNames, toHebrewDate } from "../../src/core/hebrew-calendar.js";
test("Hebrew calendar conversion round-trips common and leap year dates", () => {
    const commonNewYear = fromHebrewDate(5785, 0, 1);
    assert.deepEqual(toHebrewDate(commonNewYear), { year: 5785, month: 0, day: 1 });
    const leapMonths = hebrewMonthNames("he-IL", 5784);
    assert.equal(leapMonths.length, 13);
    const adarII = fromHebrewDate(5784, 6, 1);
    assert.deepEqual(toHebrewDate(adarII), { year: 5784, month: 6, day: 1 });
    assert.deepEqual(toHebrewDate(createDate(2026, 0, 8)), { year: 5786, month: 3, day: 19 });
});
test("Hebrew months navigate across year boundaries and expose valid lengths", () => {
    assert.equal(hebrewMonthNames("he-IL", 5785).length, 12);
    assert.ok([29, 30].includes(daysInHebrewMonth(5785, 0)));
    assert.deepEqual(addHebrewMonths(5785, 11, 1), { year: 5786, month: 0, day: 1 });
    assert.deepEqual(addHebrewMonths(5784, 5, 1), { year: 5784, month: 6, day: 1 });
});
test("Hebrew output uses localized month names and Hebrew custom typed dates", () => {
    const date = fromHebrewDate(5787, 0, 1);
    assert.match(formatDate(date, "he-IL", "localized", "locale", "hebrew"), /תשרי/);
    const displayed = formatCustomDate(date, "he-IL", "D MMMM YYYY", "locale", "hebrew");
    assert.match(displayed, /תשרי/);
    assert.deepEqual(parseDateInput(displayed, "he-IL", "D MMMM YYYY", "hebrew"), date);
    assert.deepEqual(parseDateInput(formatDate(date, "he-IL", "localized", "locale", "hebrew"), "he-IL", undefined, "hebrew"), date);
});
//# sourceMappingURL=hebrew-calendar.test.js.map