import assert from "node:assert/strict";
import test from "node:test";
import { createCalendarMonth } from "../../src/core/calendar-grid.js";
import { fromPersianDate, toPersianDate } from "../../src/core/persian-calendar.js";
import { fromIslamicDate, toIslamicDate } from "../../src/core/islamic-calendar.js";
import { createDate } from "../../src/core/date-utils.js";
import { compareDates } from "../../src/core/date-utils.js";
test("calendar grid has 42 cells and aligns the first of the month", () => {
    const month = createCalendarMonth({ year: 2025, month: 0, today: createDate(2025, 0, 1), weekStartsOn: 0 });
    assert.equal(month.cells.length, 42);
    assert.deepEqual(month.cells[3]?.date, createDate(2025, 0, 1));
    assert.equal(month.cells.filter((cell) => cell.isCurrentMonth).length, 31);
});
test("calendar grid handles leap February and custom week starts", () => {
    const month = createCalendarMonth({ year: 2024, month: 1, today: createDate(2024, 1, 29), weekStartsOn: 1 });
    assert.equal(month.cells.filter((cell) => cell.isCurrentMonth).length, 29);
    assert.deepEqual(month.cells[3]?.date, createDate(2024, 1, 1));
    assert.equal(month.cells.find((cell) => cell.isToday)?.date.day, 29);
});
test("Persian calendar grid renders Jalali month boundaries while retaining canonical Gregorian dates", () => {
    const firstPersianDay = fromPersianDate(1404, 0, 1);
    const month = createCalendarMonth({ year: 1404, month: 0, today: firstPersianDay, weekStartsOn: 6, calendarSystem: "persian" });
    const first = month.cells.find((cell) => cell.isCurrentMonth);
    assert.deepEqual(first?.date, firstPersianDay);
    assert.deepEqual(toPersianDate(first?.date ?? firstPersianDay), { year: 1404, month: 0, day: 1 });
    assert.equal(month.cells.filter((cell) => cell.isCurrentMonth).length, 31);
});
test("Islamic calendar grid renders Umm al-Qura month boundaries with canonical Gregorian dates", () => {
    const firstIslamicDay = fromIslamicDate(1447, 6, 1);
    const month = createCalendarMonth({ year: 1447, month: 6, today: firstIslamicDay, weekStartsOn: 0, calendarSystem: "islamic" });
    const currentMonth = month.cells.filter((cell) => cell.isCurrentMonth);
    assert.deepEqual(currentMonth[0]?.date, firstIslamicDay);
    assert.deepEqual(toIslamicDate(currentMonth[0]?.date ?? firstIslamicDay), { year: 1447, month: 6, day: 1 });
    assert.equal(currentMonth.length, 30);
    assert.equal(month.cells.length, 42);
});
test("the selected day is identified in the calendar", () => {
    const month = createCalendarMonth({
        year: 2025,
        month: 0,
        today: createDate(2025, 0, 1),
        weekStartsOn: 0,
        selectedDate: createDate(2025, 0, 10),
    });
    assert.equal(month.cells.find((cell) => cell.date.day === 10 && cell.isCurrentMonth)?.isSelected, true);
    assert.equal(month.cells.find((cell) => cell.date.day === 11 && cell.isCurrentMonth)?.isSelected, false);
});
test("switching to range selection clears a stale single-date selection", () => {
    const staleDate = createDate(2026, 11, 24);
    const range = { start: createDate(2026, 11, 9), end: createDate(2026, 11, 21) };
    const month = createCalendarMonth({
        year: 2026,
        month: 11,
        today: createDate(2026, 11, 9),
        weekStartsOn: 0,
    });
    const selectedCells = month.cells.filter((cell) => compareDates(cell.date, range.start) >= 0 && compareDates(cell.date, range.end) <= 0);
    assert.deepEqual(selectedCells.map((cell) => cell.date.day), [9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21]);
    assert.equal(selectedCells.some((cell) => compareDates(cell.date, staleDate) === 0), false);
});
//# sourceMappingURL=calendar-grid.test.js.map