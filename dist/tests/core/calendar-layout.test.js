import assert from "node:assert/strict";
import test from "node:test";
import { createCalendarMonth } from "../../src/core/calendar-grid.js";
import { orderCalendarCells } from "../../src/core/calendar-layout.js";
import { createDate } from "../../src/core/date-utils.js";
test("horizontal layout keeps chronological week rows", () => {
    const calendar = createCalendarMonth({ year: 2027, month: 2, today: createDate(2027, 2, 1), weekStartsOn: 0 });
    assert.deepEqual(orderCalendarCells(calendar.cells, "horizontal"), calendar.cells);
});
test("vertical layout fills weekday rows with chronological week columns", () => {
    const calendar = createCalendarMonth({ year: 2027, month: 2, today: createDate(2027, 2, 1), weekStartsOn: 0 });
    const cells = orderCalendarCells(calendar.cells, "vertical");
    assert.equal(cells.length, 42);
    assert.deepEqual(cells.slice(0, 7).map((cell) => cell.date), [
        createDate(2027, 1, 28),
        createDate(2027, 2, 1),
        createDate(2027, 2, 2),
        createDate(2027, 2, 3),
        createDate(2027, 2, 4),
        createDate(2027, 2, 5),
        createDate(2027, 2, 6),
    ]);
    assert.deepEqual(cells.slice(7, 14).map((cell) => cell.date), [
        createDate(2027, 2, 7),
        createDate(2027, 2, 8),
        createDate(2027, 2, 9),
        createDate(2027, 2, 10),
        createDate(2027, 2, 11),
        createDate(2027, 2, 12),
        createDate(2027, 2, 13),
    ]);
});
//# sourceMappingURL=calendar-layout.test.js.map