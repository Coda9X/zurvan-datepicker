import { addDays, compareDates, createDate, startOfMonth, weekday } from "./date-utils.js";
export function createCalendarMonth(options) {
    const { year, month, today, weekStartsOn } = options;
    if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) {
        throw new RangeError("weekStartsOn must be between 0 and 6.");
    }
    const first = startOfMonth(createDate(year, month, 1));
    const leadingDays = (weekday(first) - weekStartsOn + 7) % 7;
    const gridStart = addDays(first, -leadingDays);
    const cells = Array.from({ length: 42 }, (_, index) => {
        const date = addDays(gridStart, index);
        return {
            date,
            isCurrentMonth: date.year === year && date.month === month,
            isToday: compareDates(date, today) === 0,
            isSelected: Boolean(options.selectedDate && compareDates(date, options.selectedDate) === 0),
            isDisabled: options.isDateDisabled?.(date) ?? false,
        };
    });
    return { year, month, weekStartsOn, cells };
}
//# sourceMappingURL=calendar-grid.js.map