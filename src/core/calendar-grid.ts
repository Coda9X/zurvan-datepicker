import { addDays, compareDates, createDate, startOfMonth, weekday } from "./date-utils.js";
import type { CalendarDate, CalendarMonth } from "./types.js";
import { fromPersianDate, toPersianDate } from "./persian-calendar.js";
import { fromIslamicDate, toIslamicDate } from "./islamic-calendar.js";
import { fromHebrewDate, toHebrewDate } from "./hebrew-calendar.js";
import type { CalendarSystem } from "./types.js";

export interface CalendarGridOptions {
  readonly year: number;
  readonly month: number;
  readonly today: CalendarDate;
  readonly weekStartsOn: number;
  readonly selectedDate?: CalendarDate | null;
  readonly isDateDisabled?: (date: CalendarDate) => boolean;
  readonly calendarSystem?: CalendarSystem;
}

export function createCalendarMonth(options: CalendarGridOptions): CalendarMonth {
  const { year, month, today, weekStartsOn } = options;
  if (!Number.isInteger(weekStartsOn) || weekStartsOn < 0 || weekStartsOn > 6) {
    throw new RangeError("weekStartsOn must be between 0 and 6.");
  }
  const first = options.calendarSystem === "persian"
    ? fromPersianDate(year, month, 1)
    : options.calendarSystem === "islamic" ? fromIslamicDate(year, month, 1)
      : options.calendarSystem === "hebrew" ? fromHebrewDate(year, month, 1) : startOfMonth(createDate(year, month, 1));
  const leadingDays = (weekday(first) - weekStartsOn + 7) % 7;
  const gridStart = addDays(first, -leadingDays);
  const cells = Array.from({ length: 42 }, (_, index) => {
    const date = addDays(gridStart, index);
    return {
      date,
      isCurrentMonth: options.calendarSystem === "persian"
        ? (() => { const parts = toPersianDate(date); return parts.year === year && parts.month === month; })()
        : options.calendarSystem === "islamic"
          ? (() => { const parts = toIslamicDate(date); return parts.year === year && parts.month === month; })()
          : options.calendarSystem === "hebrew"
            ? (() => { const parts = toHebrewDate(date); return parts.year === year && parts.month === month; })()
          : date.year === year && date.month === month,
      isToday: compareDates(date, today) === 0,
      isSelected: Boolean(options.selectedDate && compareDates(date, options.selectedDate) === 0),
      isDisabled: options.isDateDisabled?.(date) ?? false,
    };
  });
  return { year, month, weekStartsOn, cells };
}
