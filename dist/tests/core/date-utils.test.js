import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import test from "node:test";
import { addDays, addMonths, createDate, daysInMonth } from "../../src/core/date-utils.js";
test("Gregorian date helpers handle leap days and month boundaries", () => {
    assert.equal(daysInMonth(2024, 1), 29);
    assert.deepEqual(addDays(createDate(2024, 1, 28), 1), createDate(2024, 1, 29));
    assert.deepEqual(addDays(createDate(2024, 2, 1), -1), createDate(2024, 1, 29));
});
test("month navigation clamps the day and crosses year boundaries", () => {
    assert.deepEqual(addMonths(createDate(2025, 0, 31), 1), createDate(2025, 1, 28));
    assert.deepEqual(addMonths(createDate(2025, 0, 1), -1), createDate(2024, 11, 1));
});
test("invalid dates are rejected", () => {
    assert.throws(() => createDate(2025, 1, 29), RangeError);
});
test("calendar years below 100 retain their supplied year", () => {
    assert.deepEqual(createDate(42, 1, 28), { year: 42, month: 1, day: 28 });
    assert.equal(daysInMonth(42, 1), 28);
});
test("Gregorian month lengths and leap years cover every boundary", () => {
    assert.deepEqual(Array.from({ length: 12 }, (_, month) => daysInMonth(2025, month)), [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]);
    assert.equal(daysInMonth(2024, 1), 29);
    assert.equal(daysInMonth(2000, 1), 29);
    assert.equal(daysInMonth(1900, 1), 28);
});
test("month changes preserve valid dates and clamp month ends", () => {
    assert.deepEqual(addMonths(createDate(2024, 1, 29), 12), createDate(2025, 1, 28));
    assert.deepEqual(addMonths(createDate(2026, 11, 31), 1), createDate(2027, 0, 31));
});
test("date-only calendar arithmetic and formatting ignore local skipped days", () => {
    const result = spawnSync(process.execPath, ["--input-type=module", "-e", `
    import { addDays, createDate, weekday } from "./dist/src/core/date-utils.js";
    import { formatDate } from "./dist/src/core/date-format.js";
    const date = createDate(2011, 11, 30);
    process.stdout.write(JSON.stringify({ date, next: addDays(date, 1), weekday: weekday(date), formatted: formatDate(date, "en-US", "localized") }));
  `], { encoding: "utf8", env: { ...process.env, TZ: "Pacific/Apia" } });
    assert.equal(result.status, 0, result.stderr);
    assert.deepEqual(JSON.parse(result.stdout), {
        date: { year: 2011, month: 11, day: 30 },
        next: { year: 2011, month: 11, day: 31 },
        weekday: 5,
        formatted: "December 30, 2011",
    });
});
//# sourceMappingURL=date-utils.test.js.map