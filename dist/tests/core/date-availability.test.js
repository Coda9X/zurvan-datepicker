import assert from "node:assert/strict";
import test from "node:test";
import { isDateDisabled, rangeContainsDisabledDate, rangeContainsUnavailableDate } from "../../src/core/date-availability.js";
import { createDate } from "../../src/core/date-utils.js";
test("date availability observes inclusive bounds and weekday rules", () => {
    const availability = {
        minDate: createDate(2026, 8, 10),
        maxDate: createDate(2026, 8, 20),
        disabledWeekdays: [5],
    };
    assert.equal(isDateDisabled(createDate(2026, 8, 9), availability), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 10), availability), false);
    assert.equal(isDateDisabled(createDate(2026, 8, 11), availability), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 21), availability), true);
});
test("range validation checks every date inclusively", () => {
    const blocked = createDate(2026, 8, 15);
    const isDisabled = (date) => date.year === blocked.year && date.month === blocked.month && date.day === blocked.day;
    assert.equal(rangeContainsDisabledDate({ start: createDate(2026, 8, 10), end: createDate(2026, 8, 20) }, isDisabled), true);
    assert.equal(rangeContainsDisabledDate({ start: createDate(2026, 8, 10), end: createDate(2026, 8, 14) }, isDisabled), false);
    assert.equal(rangeContainsDisabledDate({ start: blocked, end: blocked }, isDisabled), true);
});
test("adjacent-month cells are subject to date availability", () => {
    const availability = { minDate: createDate(2026, 8, 22) };
    assert.equal(isDateDisabled(createDate(2026, 7, 31), availability), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 21), availability), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 22), availability), false);
    assert.equal(isDateDisabled(createDate(2026, 9, 1), availability), false);
});
test("range validation rejects an endpoint before the minimum date", () => {
    const availability = { minDate: createDate(2026, 8, 22) };
    assert.equal(rangeContainsUnavailableDate({ start: createDate(2026, 8, 1), end: createDate(2026, 9, 9) }, availability), true);
    assert.equal(rangeContainsUnavailableDate({ start: createDate(2026, 8, 22), end: createDate(2026, 9, 9) }, availability), false);
});
test("availability playground rules support allow, block, and any-match combinations", () => {
    const saturday = createDate(2026, 8, 26);
    const sunday = createDate(2026, 8, 27);
    const blockedDays = {
        rules: [
            { type: "weekday", effect: "allow", weekdays: [6] },
            { type: "day-of-month", effect: "block", startDay: 20, endDay: 28 },
        ],
    };
    assert.equal(isDateDisabled(saturday, blockedDays), true);
    assert.equal(isDateDisabled(sunday, blockedDays), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 19), blockedDays), false);
    assert.equal(isDateDisabled(saturday, { ...blockedDays, ruleCombination: "any" }), false);
    assert.equal(isDateDisabled(sunday, { ...blockedDays, ruleCombination: "any" }), true);
    assert.equal(isDateDisabled(createDate(2026, 8, 19), { ...blockedDays, ruleCombination: "any" }), false);
});
test("large range checks use the repeating Gregorian rule cycle", () => {
    const start = createDate(1, 0, 1);
    const end = createDate(9999, 11, 31);
    assert.equal(rangeContainsUnavailableDate({ start, end }, {}), false);
    assert.equal(rangeContainsUnavailableDate({ start, end }, { enabledWeekdays: [0, 1, 2, 3, 4, 5, 6] }), false);
    assert.equal(rangeContainsUnavailableDate({ start, end }, { disabledWeekdays: [5] }), true);
    assert.equal(rangeContainsUnavailableDate({ start, end }, { minDate: createDate(2, 0, 1) }), true);
    assert.equal(rangeContainsUnavailableDate({ start: end, end: start }, { disabledWeekdays: [5] }), true);
});
//# sourceMappingURL=date-availability.test.js.map